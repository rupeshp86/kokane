from typing import Optional
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.deps import advocate_write_context, workspace_context
from app.models import CalendarEvent, CalendarEventDetails, CalendarEventKind, CalendarEventStatus, Document, EventDocument, HearingOutcome, Proceeding, TaskDetails, Venue
from app.schemas import CalendarEventCreate, CalendarEventRead, CalendarEventUpdate
from app.services import as_utc, audit, ensure_user_in_workspace
from app.work_links import lock_workspace, resolve_case, visible_work

router = APIRouter(prefix="/calendar", tags=["calendar"])
DETAIL_KEYS = ("venue_id", "room", "agenda", "checklist", "required_document_ids")


def serialize_event(db: Session, event: CalendarEvent) -> CalendarEventRead:
    details = event.details
    fields = {key: getattr(details, key, None) for key in ("venue_id", "room", "agenda", "hearing_id")}
    if details:
        hearing = db.get(HearingOutcome, details.hearing_id) if details.hearing_id else None
        fields.update(checklist=details.checklist, required_document_ids=details.required_document_ids,
                      client_ids=hearing.client_ids if hearing else [])
    return CalendarEventRead.model_validate({
        **{column.name: getattr(event, column.name) for column in CalendarEvent.__table__.columns}, **fields,
    })


def visible_events(user, workspace_id):
    matter_id = func.coalesce(CalendarEvent.matter_id, Proceeding.matter_id)
    query = select(CalendarEvent).outerjoin(Proceeding, Proceeding.id == CalendarEvent.proceeding_id)
    return visible_work(query, CalendarEvent, user, workspace_id, matter_id)


def find_event(db, user, workspace_id, event_id):
    event = db.scalar(visible_events(user, workspace_id).where(CalendarEvent.id == event_id))
    if event is None:
        raise HTTPException(404, "Calendar event not found")
    return event


def save_event_fields(db, event, values, *, creating=False):
    details = event.details
    extra = {key: values.pop(key) for key in DETAIL_KEYS if key in values}
    proceeding_id = values.get("proceeding_id", event.proceeding_id)
    matter_id = resolve_case(db, event.workspace_id, values.get("matter_id", event.matter_id), proceeding_id)
    old_matter_id = event.matter_id
    venue_id = extra.get("venue_id")
    if venue_id and db.scalar(select(Venue.id).where(Venue.workspace_id == event.workspace_id, Venue.id == venue_id)) is None:
        raise HTTPException(422, "Choose a venue in this workspace.")
    starts = as_utc(values.get("starts_at", event.starts_at))
    ends = as_utc(values.get("ends_at", event.ends_at))
    if ends <= starts:
        raise HTTPException(422, "End time must be after the start time.")
    kind = values.get("kind", event.kind)
    if details and details.hearing_id:
        outcome = db.get(HearingOutcome, details.hearing_id)
        next_status = values.get("status", event.status)
        if kind != CalendarEventKind.HEARING or next_status == CalendarEventStatus.AWAITED or starts <= as_utc(outcome.held_at):
            raise HTTPException(422, "Use the hearing outcome to clear the date, or choose a later hearing date.")
        if starts != as_utc(event.starts_at) or next_status != event.status:
            if db.scalar(select(HearingOutcome.id).where(HearingOutcome.event_id == event.id)):
                raise HTTPException(409, "This event already has a recorded outcome.")
            outcome.status, outcome.next_date = next_status, starts
            latest = db.scalar(select(HearingOutcome.id).where(HearingOutcome.proceeding_id == proceeding_id)
                .order_by(HearingOutcome.held_at.desc(), HearingOutcome.created_at.desc(), HearingOutcome.id.desc()).limit(1))
            if latest == outcome.id:
                db.get(Proceeding, proceeding_id).next_date = starts
    if kind == CalendarEventKind.HEARING and not proceeding_id and (creating or event.kind != kind or event.proceeding_id):
        raise HTTPException(422, "Choose the case for this hearing.")
    if not creating and (event.matter_id != matter_id or event.proceeding_id != proceeding_id or event.kind != kind):
        if db.scalar(select(HearingOutcome.id).where(HearingOutcome.event_id == event.id)):
            raise HTTPException(409, "This hearing's case is locked after an outcome is recorded.")
        if event.matter_id != matter_id or event.proceeding_id != proceeding_id:
            if db.scalar(select(TaskDetails.task_id).where(TaskDetails.event_id == event.id).limit(1)):
                raise HTTPException(409, "Move the event's preparation tasks before moving the event.")
            if details and details.hearing_id:
                raise HTTPException(409, "Change the case from the hearing outcome.")
    if values.get("owner_id"):
        ensure_user_in_workspace(db, event.workspace_id, values["owner_id"])
    values.update(starts_at=starts, ends_at=ends, matter_id=matter_id)
    for key, value in values.items():
        setattr(event, key, value)
    if extra:
        if details is None:
            details = event.details = CalendarEventDetails()
        requested = set(extra.pop("required_document_ids", details.required_document_ids))
        if requested:
            matched = set(db.scalars(select(Document.id).where(
                Document.id.in_(requested), Document.workspace_id == event.workspace_id, Document.matter_id == matter_id,
            )))
            if not matter_id or matched != requested:
                raise HTTPException(422, "Choose required documents from the event's matter.")
        existing = {link.document_id: link for link in details.required_documents}
        details.required_documents = [
            existing[id_] if id_ in existing else EventDocument(document_id=id_) for id_ in sorted(requested)
        ]
        if "checklist" in extra:
            seen = set()
            for item in extra["checklist"]:
                item["id"] = str(item["id"])
                item["title"] = item["title"].strip()
                if not item["title"] or item["id"] in seen:
                    raise HTTPException(422, "Enter a title for every preparation item and use unique IDs.")
                seen.add(item["id"])
        for key, value in extra.items():
            setattr(details, key, value)
    elif details and details.required_documents and matter_id != old_matter_id:
        raise HTTPException(409, "Remove required documents before moving the event.")


@router.get("", response_model=list[CalendarEventRead])
def list_calendar(start: Optional[datetime] = None, end: Optional[datetime] = None, context=Depends(workspace_context)):
    user, workspace_id, db = context
    query = visible_events(user, workspace_id).order_by(CalendarEvent.starts_at.asc())
    if start:
        query = query.where(CalendarEvent.ends_at >= as_utc(start))
    if end:
        query = query.where(CalendarEvent.starts_at <= as_utc(end))
    return [serialize_event(db, event) for event in db.scalars(query)]


@router.post("", response_model=CalendarEventRead, status_code=201)
def create_calendar_event(payload: CalendarEventCreate, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    values = payload.model_dump(exclude_unset=True)
    values.setdefault("owner_id", user.id)
    values.setdefault("reminder_minutes", payload.reminder_minutes)
    event = CalendarEvent(workspace_id=workspace_id, kind=payload.kind, status=payload.status)
    save_event_fields(db, event, values, creating=True)
    db.add(event)
    db.flush()
    audit(db, workspace_id, user.id, "calendar_event.created", "calendar_event", event.id)
    db.commit()
    return serialize_event(db, event)


@router.get("/{event_id}", response_model=CalendarEventRead)
def read_calendar_event(event_id: UUID, context=Depends(workspace_context)):
    user, workspace_id, db = context
    return serialize_event(db, find_event(db, user, workspace_id, event_id))


@router.patch("/{event_id}", response_model=CalendarEventRead)
def update_calendar_event(event_id: UUID, payload: CalendarEventUpdate, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    event = find_event(db, user, workspace_id, event_id)
    save_event_fields(db, event, payload.model_dump(exclude_unset=True))
    audit(db, workspace_id, user.id, "calendar_event.updated", "calendar_event", event.id)
    db.commit()
    return serialize_event(db, event)
