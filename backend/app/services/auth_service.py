from datetime import datetime, timedelta, timezone
import re
import secrets
from typing import Optional, Tuple
import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import (
    create_access_token,
    generate_opaque_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.models import (
    ActivityLog,
    AuditLog,
    EmailVerificationToken,
    Notification,
    PasswordResetToken,
    RefreshToken,
    User,
    Workspace,
    WorkspaceMember,
    WorkspaceRole,
)
from app.schemas.auth import (
    AuthTokenResponse,
    AuthUserPayload,
    LoginRequest,
    RegisterRequest,
    WorkspaceSummary,
)
from app.services.email_service import send_transactional_email

_DUMMY_BCRYPT_HASH = hash_password("DevFlow-Dummy-Timing-Guard-123!")


def _slugify(value: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return base or "workspace"


def _unique_workspace_slug(db: Session, name: str) -> str:
    base = _slugify(name)[:90]
    candidate = base
    while db.scalar(select(Workspace.id).where(Workspace.slug == candidate)):
        candidate = f"{base}-{secrets.token_hex(3)}"
    return candidate


def _unique_username(db: Session, seed: str) -> str:
    cleaned = re.sub(r"[^a-z0-9_-]+", "", seed.lower())[:24]
    if len(cleaned) < 3 or not cleaned[0].isalnum():
        cleaned = f"dev{cleaned}"[:24]
    candidate = cleaned
    while db.scalar(select(User.id).where(User.username == candidate)):
        candidate = f"{cleaned[:20]}-{secrets.token_hex(2)}"
    return candidate


def record_audit_log(
    db: Session,
    event_type: str,
    user_id: Optional[uuid.UUID] = None,
    workspace_id: Optional[uuid.UUID] = None,
    status_value: str = "success",
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
    details: Optional[str] = None,
) -> None:
    db.add(
        AuditLog(
            user_id=user_id,
            workspace_id=workspace_id,
            event_type=event_type,
            status=status_value,
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
            details=details,
        )
    )


def get_user_workspaces(db: Session, user_id: uuid.UUID) -> list[WorkspaceSummary]:
    rows = db.execute(
        select(Workspace.id, Workspace.name, Workspace.slug, WorkspaceMember.role)
        .join(WorkspaceMember, WorkspaceMember.workspace_id == Workspace.id)
        .where(
            WorkspaceMember.user_id == user_id,
            Workspace.deleted_at.is_(None),
        )
        .order_by(Workspace.created_at.asc())
    ).all()
    return [WorkspaceSummary(id=r.id, name=r.name, slug=r.slug, role=r.role) for r in rows]


def build_user_payload(db: Session, user: User) -> AuthUserPayload:
    github_acc = user.github_account
    return AuthUserPayload(
        id=user.id,
        email=user.email,
        username=user.username,
        full_name=user.full_name,
        avatar_url=user.avatar_url,
        job_title=user.job_title,
        bio=user.bio,
        is_email_verified=user.is_email_verified,
        github_connected=github_acc is not None,
        github_username=github_acc.github_username if github_acc else None,
    )


def issue_token_pair(
    db: Session,
    user: User,
    remember_me: bool = False,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
    dev_verification_token: Optional[str] = None,
) -> AuthTokenResponse:
    access_token = create_access_token(
        subject=str(user.id),
        extra_claims={"email": user.email, "username": user.username},
    )
    raw_refresh = generate_opaque_token(40)
    ttl_days = settings.REFRESH_TOKEN_REMEMBER_DAYS if remember_me else settings.REFRESH_TOKEN_EXPIRE_DAYS
    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(raw_refresh),
            expires_at=datetime.now(timezone.utc) + timedelta(days=ttl_days),
            remember_me=remember_me,
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
    )
    db.commit()
    db.refresh(user)
    return AuthTokenResponse(
        access_token=access_token,
        refresh_token=raw_refresh,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=build_user_payload(db, user),
        workspaces=get_user_workspaces(db, user.id),
        dev_verification_token=dev_verification_token,
    )


def create_default_workspace_for_user(
    db: Session,
    user: User,
    workspace_name: Optional[str] = None,
) -> Workspace:
    resolved_name = (workspace_name or f"{user.full_name.split()[0]}'s Workspace").strip()[:120]
    workspace = Workspace(
        name=resolved_name,
        slug=_unique_workspace_slug(db, resolved_name),
        description="Default developer workspace",
        owner_id=user.id,
    )
    db.add(workspace)
    db.flush()
    db.add(
        WorkspaceMember(
            workspace_id=workspace.id,
            user_id=user.id,
            role=WorkspaceRole.OWNER.value,
        )
    )
    db.add(
        ActivityLog(
            workspace_id=workspace.id,
            actor_id=user.id,
            action="workspace.created",
            entity_type="workspace",
            entity_id=str(workspace.id),
            summary=f"{user.full_name} created workspace {workspace.name}",
        )
    )
    db.add(
        Notification(
            workspace_id=workspace.id,
            user_id=user.id,
            title="Welcome to DevFlow",
            message="Your workspace is ready. Create a project or connect GitHub to get started.",
            category="system",
            link_url="/projects",
        )
    )
    return workspace


def register_user(
    db: Session,
    payload: RegisterRequest,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> AuthTokenResponse:
    existing_email = db.scalar(select(User).where(User.email == payload.email))
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    if payload.username:
        existing_username = db.scalar(select(User).where(User.username == payload.username))
        if existing_username:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This username is already taken.",
            )
        username = payload.username
    else:
        username = _unique_username(db, payload.email.split("@")[0])

    user = User(
        email=payload.email,
        username=username,
        full_name=payload.full_name,
        hashed_password=hash_password(payload.password),
        is_active=True,
        is_email_verified=False,
        last_login_at=datetime.now(timezone.utc),
    )
    db.add(user)
    db.flush()

    workspace = create_default_workspace_for_user(db, user, payload.workspace_name)

    raw_verify_token = generate_opaque_token(32)
    db.add(
        EmailVerificationToken(
            user_id=user.id,
            token_hash=hash_token(raw_verify_token),
            expires_at=datetime.now(timezone.utc) + timedelta(hours=24),
        )
    )

    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={raw_verify_token}"
    send_transactional_email(
        to_email=user.email,
        subject="Verify your DevFlow email",
        text_body=f"Welcome to DevFlow! Verify your email here: {verify_url}",
        html_body=f"<p>Welcome to DevFlow! <a href='{verify_url}'>Verify your email</a>.</p>",
    )

    record_audit_log(
        db,
        event_type="auth.register",
        user_id=user.id,
        workspace_id=workspace.id,
        ip_address=ip_address,
        user_agent=user_agent,
    )

    dev_token = raw_verify_token if settings.APP_ENV != "production" and not settings.is_smtp_configured else None
    return issue_token_pair(
        db,
        user,
        remember_me=False,
        ip_address=ip_address,
        user_agent=user_agent,
        dev_verification_token=dev_token,
    )


def authenticate_user(
    db: Session,
    payload: LoginRequest,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> AuthTokenResponse:
    user = db.scalar(select(User).where(User.email == payload.email, User.deleted_at.is_(None)))
    if not user or not user.hashed_password:
        verify_password(payload.password, _DUMMY_BCRYPT_HASH)
        record_audit_log(
            db,
            event_type="auth.login.failed",
            status_value="failure",
            ip_address=ip_address,
            user_agent=user_agent,
            details="Unknown email or password-less account",
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not verify_password(payload.password, user.hashed_password):
        record_audit_log(
            db,
            event_type="auth.login.failed",
            user_id=user.id,
            status_value="failure",
            ip_address=ip_address,
            user_agent=user_agent,
            details="Incorrect password",
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Contact workspace support.",
        )

    if settings.EMAIL_VERIFICATION_REQUIRED and not user.is_email_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email address before signing in.",
        )

    user.last_login_at = datetime.now(timezone.utc)
    if not get_user_workspaces(db, user.id):
        create_default_workspace_for_user(db, user)

    record_audit_log(
        db,
        event_type="auth.login.success",
        user_id=user.id,
        ip_address=ip_address,
        user_agent=user_agent,
    )
    return issue_token_pair(
        db,
        user,
        remember_me=payload.remember_me,
        ip_address=ip_address,
        user_agent=user_agent,
    )


def rotate_refresh_token(
    db: Session,
    raw_token: str,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> AuthTokenResponse:
    token_record = db.scalar(
        select(RefreshToken).where(RefreshToken.token_hash == hash_token(raw_token))
    )
    now = datetime.now(timezone.utc)
    if not token_record:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please sign in again.",
        )

    if token_record.revoked_at is not None:
        # Possible refresh token reuse: revoke all active sessions for this user
        active_tokens = db.scalars(
            select(RefreshToken).where(
                RefreshToken.user_id == token_record.user_id,
                RefreshToken.revoked_at.is_(None),
            )
        ).all()
        for active in active_tokens:
            active.revoked_at = now
        record_audit_log(
            db,
            event_type="auth.refresh.reuse_detected",
            user_id=token_record.user_id,
            status_value="warning",
            ip_address=ip_address,
            user_agent=user_agent,
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session revoked for security. Please sign in again.",
        )

    expires_at = token_record.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= now:
        token_record.revoked_at = now
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please sign in again.",
        )

    user = db.scalar(
        select(User).where(
            User.id == token_record.user_id,
            User.is_active.is_(True),
            User.deleted_at.is_(None),
        )
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is unavailable.",
        )

    token_record.revoked_at = now
    return issue_token_pair(
        db,
        user,
        remember_me=token_record.remember_me,
        ip_address=ip_address,
        user_agent=user_agent,
    )


def revoke_refresh_token(
    db: Session,
    raw_token: Optional[str],
    user_id: Optional[uuid.UUID] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> None:
    if raw_token:
        record = db.scalar(
            select(RefreshToken).where(
                RefreshToken.token_hash == hash_token(raw_token),
                RefreshToken.revoked_at.is_(None),
            )
        )
        if record:
            record.revoked_at = datetime.now(timezone.utc)
            user_id = user_id or record.user_id
    record_audit_log(
        db,
        event_type="auth.logout",
        user_id=user_id,
        ip_address=ip_address,
        user_agent=user_agent,
    )
    db.commit()


def create_password_reset_request(
    db: Session,
    email: str,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> Optional[str]:
    user = db.scalar(select(User).where(User.email == email, User.deleted_at.is_(None)))
    if not user:
        return None

    raw_token = generate_opaque_token(32)
    db.add(
        PasswordResetToken(
            user_id=user.id,
            token_hash=hash_token(raw_token),
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=30),
        )
    )
    reset_url = f"{settings.FRONTEND_URL}/reset-password?token={raw_token}"
    send_transactional_email(
        to_email=user.email,
        subject="Reset your DevFlow password",
        text_body=f"Reset your DevFlow password using this link (valid 30 minutes): {reset_url}",
        html_body=f"<p>Click <a href='{reset_url}'>here</a> to reset your password.</p>",
    )
    record_audit_log(
        db,
        event_type="auth.password_reset.requested",
        user_id=user.id,
        ip_address=ip_address,
        user_agent=user_agent,
    )
    db.commit()
    if settings.APP_ENV != "production" and not settings.is_smtp_configured:
        return raw_token
    return None


def reset_password_with_token(
    db: Session,
    raw_token: str,
    new_password: str,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> None:
    record = db.scalar(
        select(PasswordResetToken).where(PasswordResetToken.token_hash == hash_token(raw_token))
    )
    now = datetime.now(timezone.utc)
    if not record or record.used_at is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or already used reset token.")
    expires_at = record.expires_at if record.expires_at.tzinfo else record.expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= now:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Password reset token has expired.")

    user = db.scalar(select(User).where(User.id == record.user_id, User.deleted_at.is_(None)))
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found.")

    user.hashed_password = hash_password(new_password)
    record.used_at = now

    # Revoke all existing sessions on password reset
    active_tokens = db.scalars(
        select(RefreshToken).where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
    ).all()
    for token in active_tokens:
        token.revoked_at = now

    record_audit_log(
        db,
        event_type="auth.password_reset.completed",
        user_id=user.id,
        ip_address=ip_address,
        user_agent=user_agent,
    )
    db.commit()


def verify_email_with_token(db: Session, raw_token: str) -> Tuple[User, bool]:
    record = db.scalar(
        select(EmailVerificationToken).where(EmailVerificationToken.token_hash == hash_token(raw_token))
    )
    now = datetime.now(timezone.utc)
    if not record or record.used_at is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or used verification token.")
    expires_at = record.expires_at if record.expires_at.tzinfo else record.expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= now:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Verification token has expired.")

    user = db.scalar(select(User).where(User.id == record.user_id, User.deleted_at.is_(None)))
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    already_verified = user.is_email_verified
    user.is_email_verified = True
    user.email_verified_at = now
    record.used_at = now
    record_audit_log(db, event_type="auth.email.verified", user_id=user.id)
    db.commit()
    return user, already_verified
