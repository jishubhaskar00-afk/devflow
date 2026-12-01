from datetime import datetime, timezone
from typing import Optional
from urllib.parse import urlencode

import httpx
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import create_oauth_state, encrypt_secret, verify_oauth_state
from app.models import GitHubAccount, User
from app.schemas.auth import AuthTokenResponse, GitHubOAuthStartResponse
from app.services.auth_service import (
    _unique_username,
    create_default_workspace_for_user,
    get_user_workspaces,
    issue_token_pair,
    record_audit_log,
)


def build_github_oauth_start(purpose: str = "github_login", user_id: Optional[str] = None) -> GitHubOAuthStartResponse:
    if not settings.is_github_oauth_configured:
        return GitHubOAuthStartResponse(
            configured=False,
            authorize_url=None,
            message="GitHub OAuth is not configured yet. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to .env.",
        )

    state = create_oauth_state(purpose=purpose, user_id=user_id)
    params = urlencode(
        {
            "client_id": settings.GITHUB_CLIENT_ID,
            "redirect_uri": settings.GITHUB_OAUTH_REDIRECT_URI,
            "scope": "read:user user:email repo",
            "state": state,
        }
    )
    return GitHubOAuthStartResponse(
        configured=True,
        authorize_url=f"https://github.com/login/oauth/authorize?{params}",
    )


async def complete_github_oauth(
    db: Session,
    code: str,
    state: str,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> AuthTokenResponse:
    if not settings.is_github_oauth_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GitHub OAuth is not configured on this server.",
        )

    try:
        state_payload = verify_oauth_state(state)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired GitHub OAuth state parameter.",
        ) from exc

    async with httpx.AsyncClient(timeout=15.0) as client:
        token_resp = await client.post(
            "https://github.com/login/oauth/access_token",
            headers={"Accept": "application/json"},
            data={
                "client_id": settings.GITHUB_CLIENT_ID,
                "client_secret": settings.GITHUB_CLIENT_SECRET,
                "code": code,
                "redirect_uri": settings.GITHUB_OAUTH_REDIRECT_URI,
            },
        )
        token_data = token_resp.json()
        access_token = token_data.get("access_token")
        if not access_token:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=token_data.get("error_description") or "GitHub authorization code exchange failed.",
            )

        gh_headers = {
            "Authorization": f"Bearer {access_token}",
            "Accept": "application/vnd.github+json",
        }
        profile_resp = await client.get("https://api.github.com/user", headers=gh_headers)
        if profile_resp.status_code != 200:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to fetch GitHub user profile.",
            )
        gh_profile = profile_resp.json()

        email = (gh_profile.get("email") or "").strip().lower()
        if not email:
            emails_resp = await client.get("https://api.github.com/user/emails", headers=gh_headers)
            if emails_resp.status_code == 200:
                emails = emails_resp.json()
                primary_verified = next(
                    (e["email"] for e in emails if e.get("primary") and e.get("verified")),
                    None,
                )
                any_verified = next((e["email"] for e in emails if e.get("verified")), None)
                email = (primary_verified or any_verified or "").strip().lower()

        if not email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No verified email address was returned by GitHub.",
            )

    github_user_id = int(gh_profile["id"])
    github_login = gh_profile["login"]
    avatar_url = gh_profile.get("avatar_url")
    full_name = (gh_profile.get("name") or github_login).strip()[:120]
    scopes = token_data.get("scope", "")

    existing_gh = db.scalar(select(GitHubAccount).where(GitHubAccount.github_user_id == github_user_id))
    user: Optional[User] = None

    if state_payload.get("uid"):
        user = db.scalar(select(User).where(User.id == state_payload["uid"], User.deleted_at.is_(None)))

    if not user and existing_gh:
        user = db.scalar(select(User).where(User.id == existing_gh.user_id, User.deleted_at.is_(None)))

    if not user:
        user = db.scalar(select(User).where(User.email == email, User.deleted_at.is_(None)))

    if not user:
        user = User(
            email=email,
            username=_unique_username(db, github_login),
            full_name=full_name,
            avatar_url=avatar_url,
            is_active=True,
            is_email_verified=True,
            email_verified_at=datetime.now(timezone.utc),
            last_login_at=datetime.now(timezone.utc),
        )
        db.add(user)
        db.flush()
        create_default_workspace_for_user(db, user)
    else:
        user.last_login_at = datetime.now(timezone.utc)
        if not user.avatar_url and avatar_url:
            user.avatar_url = avatar_url
        if not get_user_workspaces(db, user.id):
            create_default_workspace_for_user(db, user)

    encrypted = encrypt_secret(access_token)
    if existing_gh and existing_gh.user_id == user.id:
        existing_gh.github_username = github_login
        existing_gh.avatar_url = avatar_url
        existing_gh.encrypted_access_token = encrypted
        existing_gh.scopes = scopes
    elif not existing_gh:
        db.add(
            GitHubAccount(
                user_id=user.id,
                github_user_id=github_user_id,
                github_username=github_login,
                avatar_url=avatar_url,
                encrypted_access_token=encrypted,
                scopes=scopes,
            )
        )

    record_audit_log(
        db,
        event_type="auth.github_oauth.login",
        user_id=user.id,
        ip_address=ip_address,
        user_agent=user_agent,
        details=f"github_username={github_login}",
    )
    return issue_token_pair(db, user, remember_me=True, ip_address=ip_address, user_agent=user_agent)
