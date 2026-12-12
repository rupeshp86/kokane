from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.deps import advocate_write_context, workspace_context
from app.models import CalendarEvent, HearingOutcome, Task, TaskDependency, TaskDetails, TaskReminder, TaskStatus, User
from app.schemas import DependencyCreate, FollowUpCreate, ReminderCreate, TaskCreate, TaskRead, TaskUpdate
from app.services import as_utc, audit, ensure_user_in_workspace
from app.work_links import lock_workspace, resolve_case, visible_work

router = APIRouter(prefix="/tasks", tags=["tasks"])
DETAIL_KEYS = ("proceeding_id", "parent_task_id", "event_id", "blocker_reason")


def serialize_task(db: Session, task: Task) -> TaskRead:
    reminder = db.scalar(select(TaskReminder.remind_at).where(
        TaskReminder.task_id == task.id, TaskReminder.completed_at.is_(None),
    ).order_by(TaskReminder.remind_at).limit(1))
    values = {key: getattr(task.details, key, None) for key in (*DETAIL_KEYS, "hearing_id")}
    hearing = db.get(HearingOutcome, values["hearing_id"]) if values["hearing_id"] else None
    return TaskRead.model_validate({
        **{column.name: getattr(task, column.name) for column in Task.__table__.columns}, **values,
        "depends_on": list(db.scalars(select(TaskDependency.depends_on_id).where(TaskDependency.task_id == task.id))),
        "reminder_at": reminder,
        "client_ids": hearing.client_ids if hearing else [],
    })


def visible_tasks(user, workspace_id):
    return visible_work(select(Task), Task, user, workspace_id, Task.matter_id)


def find_task(db, user, workspace_id, task_id):
    task = db.scalar(visible_tasks(user, workspace_id).where(Task.id == task_id))
    if task is None:
        raise HTTPException(404, "Task not found")
    return task


def graph_targets(db, task_id):
    yield from db.scalars(select(TaskDependency.depends_on_id).where(TaskDependency.task_id == task_id))
    yield from db.scalars(select(TaskDetails.task_id).where(TaskDetails.parent_task_id == task_id))


def reaches(db, source, target):
    pending = [source]
    visited = set()
    while pending:
        current = pending.pop()
        if current == target:
            return True
        if current in visited:
            continue
        visited.add(current)
        pending.extend(graph_targets(db, current))
    return False


def replace_dependencies(db, task, requested):
    links = list(db.scalars(select(TaskDependency).where(TaskDependency.task_id == task.id)))
    existing = {link.depends_on_id: link for link in links}
    for dependency_id in set(requested) - existing.keys():
        dependency = db.get(Task, dependency_id)
        if dependency is None or dependency.workspace_id != task.workspace_id or not task.matter_id or dependency.matter_id != task.matter_id:
            raise HTTPException(422, "Choose a prerequisite from the same matter.")
        if reaches(db, dependency_id, task.id):
            raise HTTPException(422, "This prerequisite would create a dependency cycle.")
        db.add(TaskDependency(task_id=task.id, depends_on_id=dependency_id))
    for dependency_id in existing.keys() - set(requested):
        db.delete(existing[dependency_id])
    db.flush()


def set_reminder(db, task_id, remind_at, channel="in_app"):
    db.execute(delete(TaskReminder).where(TaskReminder.task_id == task_id, TaskReminder.completed_at.is_(None)))
    if remind_at is not None:
        db.add(TaskReminder(task_id=task_id, remind_at=as_utc(remind_at), channel=channel))


def apply_task(db: Session, task: Task, changes: dict, *, creating: bool = False) -> None:
    detail = task.details
    fields = {key: changes.pop(key, getattr(detail, key, None)) for key in DETAIL_KEYS}
    if not creating and fields["parent_task_id"] != getattr(detail, "parent_task_id", None):
        raise HTTPException(422, "A saved subtask keeps its parent task.")
    parent = db.get(Task, fields["parent_task_id"]) if fields["parent_task_id"] else None
    if fields["parent_task_id"] and (parent is None or parent.workspace_id != task.workspace_id or
                                    (parent.details and parent.details.parent_task_id)):
        raise HTTPException(422, "Choose a main task in this workspace as the parent.")
    matter_id = changes.pop("matter_id", task.matter_id)
    if parent and creating:
        parent_case = parent.details.proceeding_id if parent.details else None
        if matter_id not in (None, parent.matter_id) or fields["proceeding_id"] not in (None, parent_case):
            raise HTTPException(422, "A subtask inherits its parent's matter and case.")
        matter_id, fields["proceeding_id"] = parent.matter_id, parent_case
    matter_id = resolve_case(db, task.workspace_id, matter_id, fields["proceeding_id"])
    if parent and (parent.matter_id != matter_id or getattr(parent.details, "proceeding_id", None) != fields["proceeding_id"]):
        raise HTTPException(422, "A subtask inherits its parent's matter and case.")
    event = db.get(CalendarEvent, fields["event_id"]) if fields["event_id"] else None
    if fields["event_id"] and (event is None or event.workspace_id != task.workspace_id or
                                event.matter_id != matter_id or event.proceeding_id != fields["proceeding_id"]):
        raise HTTPException(422, "Keep the preparation task on its event's matter and case.")
    if detail and detail.hearing_id and (matter_id != task.matter_id or fields["proceeding_id"] != detail.proceeding_id):
        raise HTTPException(422, "Keep this follow-up on its hearing's case.")
    if not creating and (matter_id != task.matter_id or fields["proceeding_id"] != getattr(detail, "proceeding_id", None)):
        if db.scalar(select(TaskDetails.task_id).where(TaskDetails.parent_task_id == task.id).limit(1)):
            raise HTTPException(409, "A parent task with subtasks keeps its matter and case.")
        if matter_id != task.matter_id and db.scalar(select(TaskDependency.id).where(
            (TaskDependency.task_id == task.id) | (TaskDependency.depends_on_id == task.id),
        ).limit(1)):
            raise HTTPException(409, "Remove dependencies before changing the task's matter.")
    title = changes.get("title", task.title).strip()
    if len(title) < (1 if parent else 3):
        raise HTTPException(422, "Enter a task title of at least three characters, or one character for a subtask.")
    changes["title"] = title
    if changes.get("owner_id"):
        ensure_user_in_workspace(db, task.workspace_id, changes["owner_id"])
    old_status = task.status
    next_status = changes.get("status", old_status)
    if parent and parent.status == TaskStatus.COMPLETED and next_status != TaskStatus.COMPLETED:
        raise HTTPException(409, "Reopen the parent before adding or reopening unfinished subtasks.")
    if next_status == TaskStatus.BLOCKED and not (fields["blocker_reason"] or "").strip():
        if creating or old_status != TaskStatus.BLOCKED or detail:
            raise HTTPException(422, "Explain what is blocking this task.")
    if old_status == TaskStatus.COMPLETED and next_status != TaskStatus.COMPLETED:
        completed_dependant = db.scalar(select(Task.id).join(TaskDependency, TaskDependency.task_id == Task.id).where(
            TaskDependency.depends_on_id == task.id, Task.status == TaskStatus.COMPLETED,
        ).limit(1))
        if completed_dependant:
            raise HTTPException(409, "Reopen the completed tasks that depend on this one first.")
    if "due_at" in changes:
        changes["due_at"] = as_utc(changes["due_at"])
    dependencies = changes.pop("depends_on", None)
    reminder_change = "reminder_at" in changes
    reminder = changes.pop("reminder_at", None)
    task.matter_id = matter_id
    for key, value in changes.items():
        setattr(task, key, value)
    if detail or any(fields.values()):
        if detail is None:
            detail = task.details = TaskDetails()
        for key, value in fields.items():
            setattr(detail, key, value)
    db.add(task)
    db.flush()
    if dependencies is not None:
        replace_dependencies(db, task, dependencies)
    if task.status == TaskStatus.COMPLETED:
        verify_complete(db, task)
        task.completed_at = task.completed_at or datetime.now(timezone.utc)
    else:
        task.completed_at = None
    if reminder_change:
        set_reminder(db, task.id, reminder)


def verify_complete(db, task):
    if any(db.get(Task, target).status != TaskStatus.COMPLETED for target in graph_targets(db, task.id)):
        raise HTTPException(409, "Complete all prerequisites and subtasks first.")


@router.get("", response_model=list[TaskRead])
def list_tasks(context=Depends(workspace_context)):
    user, workspace_id, db = context
    return [serialize_task(db, task) for task in db.scalars(visible_tasks(user, workspace_id).order_by(
        Task.due_at.asc().nullslast(), Task.created_at.desc(),
    ))]


@router.post("", response_model=TaskRead, status_code=201)
def create_task(payload: TaskCreate, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    values = payload.model_dump(exclude_unset=True)
    values.setdefault("owner_id", user.id)
    task = Task(workspace_id=workspace_id, title=payload.title, status=TaskStatus.PLANNED)
    apply_task(db, task, values, creating=True)
    audit(db, workspace_id, user.id, "task.created", "task", task.id)
    db.commit()
    return serialize_task(db, task)


@router.get("/{task_id}", response_model=TaskRead)
def read_task(task_id: UUID, context=Depends(workspace_context)):
    user, workspace_id, db = context
    return serialize_task(db, find_task(db, user, workspace_id, task_id))


@router.patch("/{task_id}", response_model=TaskRead)
def update_task(task_id: UUID, payload: TaskUpdate, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    task = find_task(db, user, workspace_id, task_id)
    apply_task(db, task, payload.model_dump(exclude_unset=True))
    audit(db, workspace_id, user.id, "task.updated", "task", task.id, {"fields": sorted(payload.model_fields_set)})
    db.commit()
    return serialize_task(db, task)


@router.delete("/{task_id}", status_code=204)
def delete_task(task_id: UUID, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    task = find_task(db, user, workspace_id, task_id)
    if db.scalar(select(TaskDetails.task_id).where(TaskDetails.parent_task_id == task.id).limit(1)):
        raise HTTPException(409, "Remove the subtasks individually before deleting their parent.")
    db.execute(delete(TaskDependency).where((TaskDependency.task_id == task_id) | (TaskDependency.depends_on_id == task_id)))
    db.execute(delete(TaskReminder).where(TaskReminder.task_id == task_id))
    if task.details and task.details.hearing_id:
        db.get(HearingOutcome, task.details.hearing_id).follow_up = False
    db.delete(task)
    audit(db, workspace_id, user.id, "task.deleted", "task", task_id)
    db.commit()


@router.post("/{task_id}/dependencies", response_model=TaskRead)
def connect_dependency(task_id: UUID, payload: DependencyCreate, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    task = find_task(db, user, workspace_id, task_id)
    existing = serialize_task(db, task).depends_on
    replace_dependencies(db, task, [*existing, payload.depends_on_id])
    if task.status == TaskStatus.COMPLETED:
        verify_complete(db, task)
    audit(db, workspace_id, user.id, "task.dependency_connected", "task", task.id)
    db.commit()
    return serialize_task(db, task)


@router.delete("/{task_id}/dependencies/{dependency_id}", response_model=TaskRead)
def disconnect_dependency(task_id: UUID, dependency_id: UUID, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    task = find_task(db, user, workspace_id, task_id)
    db.execute(delete(TaskDependency).where(TaskDependency.task_id == task.id, TaskDependency.depends_on_id == dependency_id))
    audit(db, workspace_id, user.id, "task.dependency_disconnected", "task", task.id)
    db.commit()
    return serialize_task(db, task)


@router.post("/{task_id}/follow-ups", response_model=TaskRead, status_code=201)
def create_follow_up(task_id: UUID, payload: FollowUpCreate, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    parent = find_task(db, user, workspace_id, task_id)
    task = Task(workspace_id=workspace_id, title=payload.title, status=TaskStatus.PLANNED)
    apply_task(db, task, {
        "matter_id": parent.matter_id, "proceeding_id": getattr(parent.details, "proceeding_id", None),
        "owner_id": payload.owner_id or parent.owner_id or user.id, "priority": payload.priority,
        "due_at": payload.due_at, "depends_on": [parent.id],
    }, creating=True)
    audit(db, workspace_id, user.id, "task.follow_up_created", "task", task.id)
    db.commit()
    return serialize_task(db, task)


@router.post("/{task_id}/reminders", response_model=TaskRead)
def create_reminder(task_id: UUID, payload: ReminderCreate, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    task = find_task(db, user, workspace_id, task_id)
    set_reminder(db, task.id, payload.remind_at, payload.channel)
    audit(db, workspace_id, user.id, "task.reminder_created", "task", task.id)
    db.commit()
    return serialize_task(db, task)
