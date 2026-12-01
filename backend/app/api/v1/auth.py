from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.rate_limit import rate_limit_dependency
from app.models import User
from app.schemas.auth import (
    AuthTokenResponse,
    AuthUserPayload,
    ForgotPasswordRequest,
    GitHubOAuthCallbackRequest,
    GitHubOAuthStartResponse,
    LoginRequest,
    LogoutRequest,
    RefreshTokenRequest,
    RegisterRequest,
    ResetPasswordRequest,
    VerifyEmailRequest,
)
from app.schemas.common import MessageResponse
from app.services.auth_service import (
    authenticate_user,
    build_user_payload,
    create_password_reset_request,
    get_user_workspaces,
    register_user,
    reset_password_with_token,
    revoke_refresh_token,
    rotate_refresh_token,
    verify_email_with_token,
)
from app.services.github_oauth_service import build_github_oauth_start, complete_github_oauth

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=AuthTokenResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit_dependency("auth_register", limit=15, window_seconds=300))],
)
def register(
    payload: RegisterRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    return register_user(
        db=db,
        payload=payload,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )


@router.post(
    "/login",
    response_model=AuthTokenResponse,
    dependencies=[Depends(rate_limit_dependency("auth_login", limit=25, window_seconds=300))],
)
def login(
    payload: LoginRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    return authenticate_user(
        db=db,
        payload=payload,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )


@router.post(
    "/refresh",
    response_model=AuthTokenResponse,
    dependencies=[Depends(rate_limit_dependency("auth_refresh", limit=60, window_seconds=300))],
)
def refresh_token(
    payload: RefreshTokenRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    return rotate_refresh_token(
        db=db,
        raw_token=payload.refresh_token,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )


@router.post("/logout", response_model=MessageResponse)
def logout(
    payload: LogoutRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> MessageResponse:
    revoke_refresh_token(
        db=db,
        raw_token=payload.refresh_token,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    return MessageResponse(message="Logged out successfully.")


@router.post(
    "/forgot-password",
    response_model=MessageResponse,
    dependencies=[Depends(rate_limit_dependency("auth_forgot", limit=10, window_seconds=300))],
)
def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> MessageResponse:
    dev_token = create_password_reset_request(
        db=db,
        email=payload.email,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    return MessageResponse(
        message="If an account exists for that email, password reset instructions have been sent.",
        dev_token=dev_token,
    )


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(
    payload: ResetPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> MessageResponse:
    reset_password_with_token(
        db=db,
        raw_token=payload.token,
        new_password=payload.new_password,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    return MessageResponse(message="Your password has been reset. Please sign in with your new password.")


@router.post("/verify-email", response_model=MessageResponse)
def verify_email(
    payload: VerifyEmailRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    _, already_verified = verify_email_with_token(db=db, raw_token=payload.token)
    if already_verified:
        return MessageResponse(message="Email address was already verified.")
    return MessageResponse(message="Email address verified successfully.")


@router.get("/github/login", response_model=GitHubOAuthStartResponse)
def github_oauth_start() -> GitHubOAuthStartResponse:
    return build_github_oauth_start(purpose="github_login")


@router.post("/github/callback", response_model=AuthTokenResponse)
async def github_oauth_callback(
    payload: GitHubOAuthCallbackRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    return await complete_github_oauth(
        db=db,
        code=payload.code,
        state=payload.state,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )


@router.get("/me")
def get_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    user_payload: AuthUserPayload = build_user_payload(db, current_user)
    workspaces = get_user_workspaces(db, current_user.id)
    return {
        "user": user_payload,
        "workspaces": workspaces,
    }
