from typing import List, Tuple
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_workspace_role
from app.core.database import get_db
from app.models import ActivityLog, User, Workspace, WorkspaceMember, WorkspaceRole
from app.schemas.workspace import (
    CreateWorkspaceRequest,
    UpdateMemberRoleRequest,
    WorkspaceMemberResponse,
    WorkspaceResponse,
)
from app.services.auth_service import _unique_workspace_slug, record_audit_log

router = APIRouter(prefix="/workspaces", tags=["Workspaces"])


@router.get("", response_model=List[WorkspaceResponse])
def list_workspaces(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[WorkspaceResponse]:
    rows = db.execute(
        select(Workspace, WorkspaceMember.role)
        .join(WorkspaceMember, WorkspaceMember.workspace_id == Workspace.id)
        .where(
            WorkspaceMember.user_id == current_user.id,
            Workspace.deleted_at.is_(None),
        )
        .order_by(Workspace.created_at.asc())
    ).all()

    results: List[WorkspaceResponse] = []
    for ws, role in rows:
        count = db.scalar(
            select(func.count(WorkspaceMember.id)).where(WorkspaceMember.workspace_id == ws.id)
        ) or 1
        results.append(
            WorkspaceResponse(
                id=ws.id,
                name=ws.name,
                slug=ws.slug,
                description=ws.description,
                owner_id=ws.owner_id,
                role=role,
                member_count=count,
                created_at=ws.created_at,
            )
        )
    return results


@router.post("", response_model=WorkspaceResponse, status_code=status.HTTP_201_CREATED)
def create_workspace(
    payload: CreateWorkspaceRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WorkspaceResponse:
    name = " ".join(payload.name.strip().split())
    workspace = Workspace(
        name=name,
        slug=_unique_workspace_slug(db, name),
        description=payload.description.strip() if payload.description else None,
        owner_id=current_user.id,
    )
    db.add(workspace)
    db.flush()

    db.add(
        WorkspaceMember(
            workspace_id=workspace.id,
            user_id=current_user.id,
            role=WorkspaceRole.OWNER.value,
        )
    )
    db.add(
        ActivityLog(
            workspace_id=workspace.id,
            actor_id=current_user.id,
            action="workspace.created",
            entity_type="workspace",
            entity_id=str(workspace.id),
            summary=f"{current_user.full_name} created workspace {workspace.name}",
        )
    )
    record_audit_log(
        db,
        event_type="workspace.created",
        user_id=current_user.id,
        workspace_id=workspace.id,
    )
    db.commit()
    db.refresh(workspace)
    return WorkspaceResponse(
        id=workspace.id,
        name=workspace.name,
        slug=workspace.slug,
        description=workspace.description,
        owner_id=workspace.owner_id,
        role=WorkspaceRole.OWNER.value,
        member_count=1,
        created_at=workspace.created_at,
    )


@router.get("/current/members", response_model=List[WorkspaceMemberResponse])
def list_current_workspace_members(
    context: Tuple[Workspace, str] = Depends(require_workspace_role(WorkspaceRole.VIEWER)),
    db: Session = Depends(get_db),
) -> List[WorkspaceMemberResponse]:
    workspace, _ = context
    rows = db.execute(
        select(WorkspaceMember, User)
        .join(User, User.id == WorkspaceMember.user_id)
        .where(WorkspaceMember.workspace_id == workspace.id, User.deleted_at.is_(None))
        .order_by(WorkspaceMember.created_at.asc())
    ).all()
    return [
        WorkspaceMemberResponse(
            user_id=user.id,
            email=user.email,
            username=user.username,
            full_name=user.full_name,
            avatar_url=user.avatar_url,
            role=member.role,
            joined_at=member.created_at,
        )
        for member, user in rows
    ]


@router.patch("/current/members/{member_user_id}", response_model=WorkspaceMemberResponse)
def update_member_role(
    member_user_id: uuid.UUID,
    payload: UpdateMemberRoleRequest,
    context: Tuple[Workspace, str] = Depends(require_workspace_role(WorkspaceRole.ADMIN)),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WorkspaceMemberResponse:
    workspace, _ = context
    if member_user_id == workspace.owner_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Workspace owner role cannot be modified.",
        )

    member = db.scalar(
        select(WorkspaceMember).where(
            WorkspaceMember.workspace_id == workspace.id,
            WorkspaceMember.user_id == member_user_id,
        )
    )
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace member not found.")

    user = db.scalar(select(User).where(User.id == member_user_id))
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    member.role = payload.role.value
    record_audit_log(
        db,
        event_type="workspace.member_role.updated",
        user_id=current_user.id,
        workspace_id=workspace.id,
        details=f"target_user={member_user_id}, role={payload.role.value}",
    )
    db.commit()
    return WorkspaceMemberResponse(
        user_id=user.id,
        email=user.email,
        username=user.username,
        full_name=user.full_name,
        avatar_url=user.avatar_url,
        role=member.role,
        joined_at=member.created_at,
    )
