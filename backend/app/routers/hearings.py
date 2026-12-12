from datetime import timedelta
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.deps import advocate_write_context, workspace_context
from app.models import (
    CalendarEvent, CalendarEventDetails, CalendarEventKind, CalendarEventStatus, HearingClient,
    HearingOutcome, Matter, Priority, Proceeding, Task, TaskDetails, TaskStatus,
)
from app.routers.calendar import serialize_event
from app.routers.tasks import serialize_task
from app.schemas import HearingCreate, HearingRead, HearingSave, HearingUpdate, ProceedingRead
from app.services import as_utc, audit
from app.work_links import lock_workspace, visible_work

router = APIRouter(prefix="/hearings", tags=["hearings"])


def visible_hearings(user, workspace_id):
    return visible_work(select(HearingOutcome), HearingOutcome, user, workspace_id, HearingOutcome.matter_id)


def find_hearing(db, user, workspace_id, hearing_id):
    outcome = db.scalar(visible_hearings(user, workspace_id).where(HearingOutcome.id == hearing_id))
    if outcome is None:
        raise HTTPException(404, "Hearing outcome not found.")
    return outcome


def linked_event(db, outcome):
    return db.scalar(select(CalendarEvent).join(CalendarEventDetails).where(CalendarEventDetails.hearing_id == outcome.id))


def linked_task(db, outcome):
    return db.scalar(select(Task).join(TaskDetails, TaskDetails.task_id == Task.id).where(TaskDetails.hearing_id == outcome.id))


def save_outcome(db: Session, outcome, values, actor_id, *, creating=False):
    schedule_changed = bool({"next_date", "status"} & values.keys())
    workspace_id = outcome.workspace_id
    proceeding_id = values.pop("proceeding_id", outcome.proceeding_id)
    proceeding = db.scalar(select(Proceeding).where(Proceeding.id == proceeding_id, Proceeding.workspace_id == workspace_id))
    if proceeding is None:
        raise HTTPException(422, "Choose a case in this workspace.")
    if not creating and proceeding_id != outcome.proceeding_id:
        raise HTTPException(409, "A recorded hearing keeps its original case.")
    matter = db.get(Matter, proceeding.matter_id)
    allowed = {matter.client_id, *proceeding.additional_client_ids}
    requested = set(values.pop("client_ids", outcome.client_ids))
    if not requested and len(allowed) == 1:
        requested = allowed
    if not requested or not requested <= allowed:
        raise HTTPException(422, "Choose the clients for this hearing from the selected case.")
    event_id = values.get("event_id", outcome.event_id)
    source = db.get(CalendarEvent, event_id) if event_id else None
    generated = linked_event(db, outcome) if not creating else None
    if event_id:
        if source is None or source.workspace_id != workspace_id or source.kind != CalendarEventKind.HEARING or (
            source.proceeding_id not in (None, proceeding_id) or source.matter_id not in (None, matter.id)
        ):
            raise HTTPException(422, "Choose a scheduled hearing for this case.")
        if generated and source.id == generated.id:
            raise HTTPException(422, "Choose the hearing that took place.")
        earlier = db.scalar(select(HearingOutcome.id).where(HearingOutcome.event_id == event_id))
        if earlier and earlier != outcome.id:
            raise HTTPException(409, "An outcome has already been recorded for this hearing.")
        if source.matter_id != matter.id and db.scalar(select(TaskDetails.task_id).where(TaskDetails.event_id == event_id).limit(1)):
            raise HTTPException(409, "Reassign preparation tasks before linking this hearing to the case.")
        source.proceeding_id, source.matter_id = proceeding_id, matter.id
    held_at = as_utc(values.get("held_at", outcome.held_at))
    next_date = as_utc(values.get("next_date", outcome.next_date))
    status = values.get("status", outcome.status)
    if status == CalendarEventStatus.AWAITED:
        next_date = None
    elif next_date is None or next_date <= held_at:
        raise HTTPException(422, "The next hearing must be after the recorded hearing. Choose Awaited if no date was given.")
    title = values.get("title", outcome.title).strip()
    summary = values.get("summary", outcome.summary).strip()
    if len(title) < 3 or not summary:
        raise HTTPException(422, "Enter a hearing title and what happened.")

    values.update(title=title, summary=summary, held_at=held_at, next_date=next_date)
    outcome.proceeding_id, outcome.matter_id = proceeding.id, matter.id
    for key, value in values.items():
        setattr(outcome, key, value)
    existing = {link.client_id: link for link in outcome.clients}
    outcome.clients = [existing[id_] if id_ in existing else HearingClient(client_id=id_) for id_ in sorted(requested)]
    db.add(outcome)
    db.flush()

    latest = db.scalar(select(HearingOutcome.id).where(HearingOutcome.proceeding_id == proceeding.id).order_by(
        HearingOutcome.held_at.desc(), HearingOutcome.created_at.desc(), HearingOutcome.id.desc(),
    ).limit(1))
    if latest == outcome.id:
        proceeding.next_date = next_date

    removed = None
    if generated and not next_date:
        if (db.scalar(select(HearingOutcome.id).where(HearingOutcome.event_id == generated.id)) or
                db.scalar(select(TaskDetails.task_id).where(TaskDetails.event_id == generated.id).limit(1)) or
                generated.details.required_documents or generated.details.checklist):
            raise HTTPException(409, "Remove the next hearing's linked preparation or outcome before clearing its date.")
        removed = generated.id
        db.delete(generated)
        generated = None
    elif next_date and (generated is None or schedule_changed):
        if generated and db.scalar(select(HearingOutcome.id).where(HearingOutcome.event_id == generated.id)):
            if as_utc(generated.starts_at) != next_date or generated.status != status:
                raise HTTPException(409, "This next hearing already has a recorded outcome.")
        if generated is None:
            generated = CalendarEvent(
                workspace_id=workspace_id, matter_id=matter.id, proceeding_id=proceeding.id,
                owner_id=source.owner_id if source else actor_id, title=proceeding.title,
                kind=CalendarEventKind.HEARING, detail=proceeding.forum, reminder_minutes=60,
                details=CalendarEventDetails(
                    hearing_id=outcome.id,
                    room=getattr(source.details, "room", None) if source else None,
                    venue_id=(getattr(source.details, "venue_id", None) if source else None)
                    or getattr(proceeding.details, "venue_id", None),
                    agenda=outcome.next_action,
                ),
            )
            db.add(generated)
            duration = timedelta(hours=1)
        else:
            duration = generated.ends_at - generated.starts_at
        generated.starts_at, generated.ends_at, generated.status = next_date, next_date + duration, status

    task = linked_task(db, outcome)
    if task is None and outcome.follow_up:
        task = Task(
            workspace_id=workspace_id, matter_id=matter.id, owner_id=source.owner_id if source else actor_id,
            title=(outcome.next_action or "").strip()[:300] or (
                "Check the next listing date" if next_date is None else "Prepare for the next hearing"
            ),
            description=outcome.title, status=TaskStatus.PLANNED, priority=Priority.HIGH,
            details=TaskDetails(proceeding_id=proceeding.id, hearing_id=outcome.id),
        )
        db.add(task)
    if task is not None:
        outcome.follow_up = True
    audit(db, workspace_id, actor_id, "hearing.created" if creating else "hearing.updated", "hearing", outcome.id)
    db.commit()
    return save_result(db, outcome, proceeding, generated, task, removed)


def save_result(db, outcome, proceeding, event, task, removed=None):
    return HearingSave(
        entry=HearingRead.model_validate(outcome),
        proceeding=ProceedingRead.model_validate(proceeding),
        event=serialize_event(db, event) if event else None,
        task=serialize_task(db, task) if task else None,
        removed_event_id=removed,
    )


@router.get("", response_model=list[HearingRead])
def list_hearings(context=Depends(workspace_context)):
    user, workspace_id, db = context
    return list(db.scalars(visible_hearings(user, workspace_id).order_by(HearingOutcome.held_at.desc())))


@router.get("/{hearing_id}", response_model=HearingRead)
def read_hearing(hearing_id: UUID, context=Depends(workspace_context)):
    user, workspace_id, db = context
    return find_hearing(db, user, workspace_id, hearing_id)


@router.post("", response_model=HearingSave, status_code=201)
def create_hearing(payload: HearingCreate, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    existing = db.scalar(select(HearingOutcome).where(
        HearingOutcome.workspace_id == workspace_id, HearingOutcome.request_id == payload.request_id,
    ))
    if existing:
        return save_result(db, existing, db.get(Proceeding, existing.proceeding_id), linked_event(db, existing), linked_task(db, existing))
    outcome = HearingOutcome(workspace_id=workspace_id, request_id=payload.request_id, status=payload.status, follow_up=payload.follow_up)
    return save_outcome(db, outcome, payload.model_dump(exclude={"request_id"}), user.id, creating=True)


@router.patch("/{hearing_id}", response_model=HearingSave)
def update_hearing(hearing_id: UUID, payload: HearingUpdate, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    outcome = find_hearing(db, user, workspace_id, hearing_id)
    return save_outcome(db, outcome, payload.model_dump(exclude_unset=True), user.id)
