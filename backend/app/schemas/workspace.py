from datetime import datetime
from typing import Optional
import uuid

from pydantic import BaseModel, Field

from app.models.workspace import WorkspaceRole


class CreateWorkspaceRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)


class WorkspaceResponse(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    description: Optional[str] = None
    owner_id: uuid.UUID
    role: str
    member_count: int = 1
    created_at: datetime

    model_config = {"from_attributes": True}


class WorkspaceMemberResponse(BaseModel):
    user_id: uuid.UUID
    email: str
    username: str
    full_name: str
    avatar_url: Optional[str] = None
    role: str
    joined_at: datetime


class UpdateMemberRoleRequest(BaseModel):
    role: WorkspaceRole
