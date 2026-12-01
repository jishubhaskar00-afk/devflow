from datetime import datetime
from typing import List, Optional
import uuid

from pydantic import BaseModel


class DashboardStats(BaseModel):
    total_projects: int
    connected_repositories: int
    open_bugs: int
    completed_tasks: int
    pending_code_reviews: int
    test_success_rate: Optional[float]


class ActivityItem(BaseModel):
    id: uuid.UUID
    action: str
    entity_type: str
    summary: str
    actor_name: Optional[str] = None
    created_at: datetime


class ProjectPreview(BaseModel):
    id: uuid.UUID
    name: str
    key: str
    status: str
    priority: str
    deadline: Optional[datetime] = None


class TaskPreview(BaseModel):
    id: uuid.UUID
    title: str
    status: str
    priority: str
    due_date: Optional[datetime] = None


class TestSeriesPoint(BaseModel):
    label: str
    passed: int
    failed: int


class NotificationItem(BaseModel):
    id: uuid.UUID
    title: str
    message: str
    category: str
    link_url: Optional[str] = None
    is_read: bool
    created_at: datetime


class DashboardOverviewResponse(BaseModel):
    workspace_id: uuid.UUID
    workspace_name: str
    role: str
    stats: DashboardStats
    recent_projects: List[ProjectPreview]
    pending_tasks: List[TaskPreview]
    recent_activity: List[ActivityItem]
    test_trend: List[TestSeriesPoint]
    unread_notifications: int
    integrations_status: dict[str, bool]
