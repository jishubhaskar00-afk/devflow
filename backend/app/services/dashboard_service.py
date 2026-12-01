import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import (
    ActivityLog,
    Bug,
    CodeReview,
    GitHubRepository,
    Notification,
    Project,
    Task,
    TestRun,
    User,
    Workspace,
)
from app.schemas.dashboard import (
    ActivityItem,
    DashboardOverviewResponse,
    DashboardStats,
    ProjectPreview,
    TaskPreview,
    TestSeriesPoint,
)


def get_dashboard_overview(
    db: Session,
    workspace: Workspace,
    role: str,
    user: User,
) -> DashboardOverviewResponse:
    total_projects = db.scalar(
        select(func.count(Project.id)).where(
            Project.workspace_id == workspace.id,
            Project.deleted_at.is_(None),
        )
    ) or 0

    connected_repos = db.scalar(
        select(func.count(GitHubRepository.id)).where(
            GitHubRepository.workspace_id == workspace.id,
            GitHubRepository.deleted_at.is_(None),
        )
    ) or 0

    open_bugs = db.scalar(
        select(func.count(Bug.id)).where(
            Bug.workspace_id == workspace.id,
            Bug.deleted_at.is_(None),
            Bug.status.notin_(["closed", "fixed"]),
        )
    ) or 0

    completed_tasks = db.scalar(
        select(func.count(Task.id)).where(
            Task.workspace_id == workspace.id,
            Task.deleted_at.is_(None),
            Task.status == "done",
        )
    ) or 0

    pending_reviews = db.scalar(
        select(func.count(CodeReview.id)).where(
            CodeReview.workspace_id == workspace.id,
            CodeReview.status == "pending",
        )
    ) or 0

    completed_runs = db.scalars(
        select(TestRun)
        .where(TestRun.workspace_id == workspace.id)
        .order_by(TestRun.created_at.desc())
        .limit(10)
    ).all()

    test_success_rate = None
    if completed_runs:
        total_tests = sum(r.total_tests or 0 for r in completed_runs)
        passed_tests = sum(r.passed_tests or 0 for r in completed_runs)
        if total_tests > 0:
            test_success_rate = round((passed_tests / total_tests) * 100.0, 1)

    recent_projects_rows = db.scalars(
        select(Project)
        .where(Project.workspace_id == workspace.id, Project.deleted_at.is_(None))
        .order_by(Project.updated_at.desc())
        .limit(5)
    ).all()

    pending_tasks_rows = db.scalars(
        select(Task)
        .where(
            Task.workspace_id == workspace.id,
            Task.deleted_at.is_(None),
            Task.status != "done",
        )
        .order_by(Task.created_at.desc())
        .limit(5)
    ).all()

    activity_rows = db.execute(
        select(ActivityLog, User.full_name)
        .outerjoin(User, User.id == ActivityLog.actor_id)
        .where(ActivityLog.workspace_id == workspace.id)
        .order_by(ActivityLog.created_at.desc())
        .limit(8)
    ).all()

    unread_notifications = db.scalar(
        select(func.count(Notification.id)).where(
            Notification.user_id == user.id,
            Notification.is_read.is_(False),
        )
    ) or 0

    test_trend = [
        TestSeriesPoint(
            label=run.created_at.strftime("%b %d"),
            passed=run.passed_tests or 0,
            failed=run.failed_tests or 0,
        )
        for run in reversed(completed_runs)
    ]

    ai_configured = bool(
        (settings.GEMINI_API_KEY and not settings.GEMINI_API_KEY.startswith("your-"))
        or (settings.OPENAI_API_KEY and not settings.OPENAI_API_KEY.startswith("your-"))
    )

    return DashboardOverviewResponse(
        workspace_id=workspace.id,
        workspace_name=workspace.name,
        role=role,
        stats=DashboardStats(
            total_projects=total_projects,
            connected_repositories=connected_repos,
            open_bugs=open_bugs,
            completed_tasks=completed_tasks,
            pending_code_reviews=pending_reviews,
            test_success_rate=test_success_rate,
        ),
        recent_projects=[
            ProjectPreview(
                id=p.id,
                name=p.name,
                key=p.key,
                status=p.status,
                priority=p.priority,
                deadline=p.deadline,
            )
            for p in recent_projects_rows
        ],
        pending_tasks=[
            TaskPreview(
                id=t.id,
                title=t.title,
                status=t.status,
                priority=t.priority,
                due_date=t.due_date,
            )
            for t in pending_tasks_rows
        ],
        recent_activity=[
            ActivityItem(
                id=log.id,
                action=log.action,
                entity_type=log.entity_type,
                summary=log.summary,
                actor_name=actor_name,
                created_at=log.created_at,
            )
            for log, actor_name in activity_rows
        ],
        test_trend=test_trend,
        unread_notifications=unread_notifications,
        integrations_status={
            "github_oauth": settings.is_github_oauth_configured,
            "ai_provider": ai_configured,
            "smtp_email": settings.is_smtp_configured,
        },
    )
