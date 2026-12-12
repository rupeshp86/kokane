from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import AuditLog, Task, TaskDependency, User, WorkspaceMembership


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def as_utc(value: Optional[datetime]) -> Optional[datetime]:
    """Normalize API timestamps before persistence so SQLite and PostgreSQL agree."""
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def audit(db: Session, workspace_id: UUID, actor_id: UUID, action: str, entity_type: str, entity_id: Optional[UUID] = None, metadata: Optional[dict] = None) -> None:
    db.add(AuditLog(workspace_id=workspace_id, actor_id=actor_id, action=action, entity_type=entity_type, entity_id=entity_id, metadata_json=metadata or {}))


def ensure_workspace_membership(db: Session, workspace_id: UUID, user_id: UUID) -> WorkspaceMembership:
    membership = db.scalar(select(WorkspaceMembership).where(WorkspaceMembership.workspace_id == workspace_id, WorkspaceMembership.user_id == user_id))
    if membership is None:
        raise HTTPException(status_code=403, detail="Record is outside the current workspace")
    return membership


def ensure_user_in_workspace(db: Session, workspace_id: UUID, user_id: UUID) -> User:
    user = db.scalar(select(User).join(WorkspaceMembership, WorkspaceMembership.user_id == User.id).where(User.id == user_id, User.is_active.is_(True), WorkspaceMembership.workspace_id == workspace_id))
    if user is None:
        raise HTTPException(status_code=422, detail="User must be an active member of the current workspace")
    return user


def ensure_task_workspace(db: Session, task_id: UUID, workspace_id: UUID) -> Task:
    task = db.scalar(select(Task).where(Task.id == task_id, Task.workspace_id == workspace_id))
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


def dependency_ids(db: Session, task_id: UUID) -> list[UUID]:
    return list(db.scalars(select(TaskDependency.depends_on_id).where(TaskDependency.task_id == task_id)).all())


def would_create_cycle(db: Session, task_id: UUID, depends_on_id: UUID) -> bool:
    if task_id == depends_on_id:
        return True
    seen: set[UUID] = set()
    stack = [depends_on_id]
    while stack:
        current = stack.pop()
        if current in seen:
            continue
        seen.add(current)
        if current == task_id:
            return True
        stack.extend(dependency_ids(db, current))
    return False


def storage_path(storage_key: str) -> Path:
    root = Path(get_settings().storage_dir).resolve()
    root.mkdir(parents=True, exist_ok=True)
    destination = (root / storage_key).resolve()
    if root not in destination.parents:
        raise HTTPException(status_code=400, detail="Invalid storage key")
    return destination
