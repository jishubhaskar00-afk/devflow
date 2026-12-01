from datetime import datetime, timezone
from typing import List, Tuple
import uuid

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_workspace_role
from app.core.database import get_db
from app.models import Notification, User, Workspace, WorkspaceRole
from app.schemas.common import MessageResponse
from app.schemas.dashboard import DashboardOverviewResponse, NotificationItem
from app.services.dashboard_service import get_dashboard_overview

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/overview", response_model=DashboardOverviewResponse)
def read_dashboard_overview(
    context: Tuple[Workspace, str] = Depends(require_workspace_role(WorkspaceRole.VIEWER)),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardOverviewResponse:
    workspace, role = context
    return get_dashboard_overview(db=db, workspace=workspace, role=role, user=current_user)


@router.get("/notifications", response_model=List[NotificationItem])
def list_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[NotificationItem]:
    items = db.scalars(
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(20)
    ).all()
    return [
        NotificationItem(
            id=item.id,
            title=item.title,
            message=item.message,
            category=item.category,
            link_url=item.link_url,
            is_read=item.is_read,
            created_at=item.created_at,
        )
        for item in items
    ]


@router.post("/notifications/read-all", response_model=MessageResponse)
def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    now = datetime.now(timezone.utc)
    items = db.scalars(
        select(Notification).where(
            Notification.user_id == current_user.id,
            Notification.is_read.is_(False),
        )
    ).all()
    for item in items:
        item.is_read = True
        item.read_at = now
    db.commit()
    return MessageResponse(message="All notifications marked as read.")


@router.post("/notifications/{notification_id}/read", response_model=MessageResponse)
def mark_notification_read(
    notification_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    item = db.scalar(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.user_id == current_user.id,
        )
    )
    if item and not item.is_read:
        item.is_read = True
        item.read_at = datetime.now(timezone.utc)
        db.commit()
    return MessageResponse(message="Notification updated.")
