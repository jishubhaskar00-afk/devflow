from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.security import hash_password, verify_password
from app.models import User
from app.schemas.auth import validate_password_strength
from app.schemas.common import MessageResponse
from app.schemas.user import ChangePasswordRequest, UpdateProfileRequest, UserProfileResponse
from app.services.auth_service import build_user_payload, record_audit_log

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserProfileResponse)
def get_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserProfileResponse:
    payload = build_user_payload(db, current_user)
    return UserProfileResponse(**payload.model_dump())


@router.patch("/me", response_model=UserProfileResponse)
def update_profile(
    payload: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserProfileResponse:
    if payload.full_name is not None:
        cleaned = " ".join(payload.full_name.strip().split())
        if len(cleaned) < 2:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Full name is too short.")
        current_user.full_name = cleaned
    if payload.job_title is not None:
        current_user.job_title = payload.job_title.strip() or None
    if payload.bio is not None:
        current_user.bio = payload.bio.strip() or None
    if payload.avatar_url is not None:
        current_user.avatar_url = payload.avatar_url.strip() or None

    record_audit_log(db, event_type="user.profile.updated", user_id=current_user.id)
    db.commit()
    db.refresh(current_user)
    return UserProfileResponse(**build_user_payload(db, current_user).model_dump())


@router.post("/me/password", response_model=MessageResponse)
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    if not current_user.hashed_password or not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect.")

    validate_password_strength(payload.new_password)
    current_user.hashed_password = hash_password(payload.new_password)
    record_audit_log(db, event_type="user.password.changed", user_id=current_user.id)
    db.commit()
    return MessageResponse(message="Password updated successfully.")
