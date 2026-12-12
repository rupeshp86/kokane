from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.deps import advocate_write_context, workspace_context
from app.models import BailApplication, CalendarEvent, Client, DiscussionCase, DocumentLinks, LandRecord, HearingClient, HearingOutcome, Matter, Proceeding, ProceedingClient, ProceedingDetails, TaskDetails, User, UserRole, Venue
from app.schemas import ProceedingCreate, ProceedingRead, ProceedingUpdate
from app.services import as_utc, audit
from app.work_links import lock_workspace

router = APIRouter(prefix="/proceedings", tags=["proceedings"])


def visible_proceedings(user: User, workspace_id: UUID):
    query = select(Proceeding).join(Matter, Matter.id == Proceeding.matter_id).where(
        Proceeding.workspace_id == workspace_id, Matter.workspace_id == workspace_id,
    )
    if user.role != UserRole.MANAGING_ADVOCATE:
        query = query.where(Matter.restricted.is_(False))
    return query


def find_proceeding(db: Session, user: User, workspace_id: UUID, proceeding_id: UUID) -> Proceeding:
    proceeding = db.scalar(visible_proceedings(user, workspace_id).where(Proceeding.id == proceeding_id))
    if proceeding is None:
        raise HTTPException(status_code=404, detail="Case not found.")
    return proceeding


def has_linked_work(db: Session, proceeding: Proceeding) -> bool:
    queries = (
        select(CalendarEvent.id).where(CalendarEvent.proceeding_id == proceeding.id),
        select(TaskDetails.task_id).where(TaskDetails.proceeding_id == proceeding.id),
        select(HearingOutcome.id).where(HearingOutcome.proceeding_id == proceeding.id),
        select(DocumentLinks.document_id).where(DocumentLinks.proceeding_id == proceeding.id),
        select(DiscussionCase.note_id).where(DiscussionCase.proceeding_id == proceeding.id),
        select(LandRecord.id).where(LandRecord.proceeding_id == proceeding.id),
        select(BailApplication.id).where(BailApplication.proceeding_id == proceeding.id),
    )
    return any(db.scalar(query.limit(1)) for query in queries)


def apply_fields(db: Session, workspace_id: UUID, proceeding: Proceeding, values: dict):
    matter_id = values.get("matter_id", proceeding.matter_id)
    matter = db.scalar(select(Matter).where(Matter.id == matter_id, Matter.workspace_id == workspace_id))
    if matter is None:
        raise HTTPException(status_code=422, detail="Choose a matter in this workspace.")
    if proceeding.id and matter_id != proceeding.matter_id and has_linked_work(db, proceeding):
        raise HTTPException(status_code=409, detail="Move the case after its linked work is reassigned.")

    details = proceeding.details
    venue_id = values.pop("venue_id", details.venue_id if details else None)
    short_name = values.pop("short_name", details.short_name if details else None)
    venue = None
    if venue_id:
        venue = db.scalar(select(Venue).where(Venue.id == venue_id, Venue.workspace_id == workspace_id))
        if venue is None:
            raise HTTPException(status_code=422, detail="Choose a venue in this workspace.")
    forum = (values.get("forum", proceeding.forum) or "").strip()
    if len(forum) < 2:
        forum = venue.title if venue else ""
    if len(forum) < 2:
        raise HTTPException(status_code=422, detail="Choose a venue or enter a court or authority.")
    values["forum"] = forum
    if details or venue_id or short_name:
        if details is None:
            details = proceeding.details = ProceedingDetails()
        details.venue_id = venue_id
        details.short_name = short_name

    requested = set(values.pop("additional_client_ids", proceeding.additional_client_ids))
    requested.discard(matter.client_id)
    if requested:
        found = set(db.scalars(select(Client.id).where(Client.workspace_id == workspace_id, Client.id.in_(requested))))
        if found != requested:
            raise HTTPException(status_code=422, detail="Choose additional clients in this workspace.")
    existing = {link.client_id: link for link in proceeding.additional_clients}
    removed = existing.keys() - requested - {matter.client_id}
    if removed and db.scalar(select(HearingClient.client_id).join(HearingOutcome).where(
        HearingOutcome.proceeding_id == proceeding.id, HearingClient.client_id.in_(removed),
    ).limit(1)):
        raise HTTPException(409, "This client is linked to a recorded hearing for the case.")
    proceeding.additional_clients = [
        existing[client_id] if client_id in existing else ProceedingClient(client_id=client_id)
        for client_id in sorted(requested)
    ]
    if "next_date" in values:
        values["next_date"] = as_utc(values["next_date"])
    for key, value in values.items():
        setattr(proceeding, key, value)
    if len(proceeding.title.strip()) < 3:
        raise HTTPException(status_code=422, detail="Enter a case title of at least three characters.")


@router.get("", response_model=list[ProceedingRead])
def list_proceedings(context: tuple[User, UUID, Session] = Depends(workspace_context)):
    user, workspace_id, db = context
    return list(db.scalars(visible_proceedings(user, workspace_id).order_by(Proceeding.next_date.asc().nullslast(), Proceeding.title)))


@router.post("", response_model=ProceedingRead, status_code=201)
def create_proceeding(payload: ProceedingCreate, context: tuple[User, UUID, Session] = Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    proceeding = Proceeding(workspace_id=workspace_id, status="active")
    apply_fields(db, workspace_id, proceeding, payload.model_dump(exclude_unset=True))
    db.add(proceeding)
    db.flush()
    audit(db, workspace_id, user.id, "proceeding.created", "proceeding", proceeding.id)
    db.commit()
    return proceeding


@router.get("/{proceeding_id}", response_model=ProceedingRead)
def read_proceeding(proceeding_id: UUID, context: tuple[User, UUID, Session] = Depends(workspace_context)):
    user, workspace_id, db = context
    return find_proceeding(db, user, workspace_id, proceeding_id)


@router.patch("/{proceeding_id}", response_model=ProceedingRead)
def update_proceeding(proceeding_id: UUID, payload: ProceedingUpdate, context: tuple[User, UUID, Session] = Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    proceeding = find_proceeding(db, user, workspace_id, proceeding_id)
    values = payload.model_dump(exclude_unset=True)
    apply_fields(db, workspace_id, proceeding, values)
    audit(db, workspace_id, user.id, "proceeding.updated", "proceeding", proceeding.id, {"fields": sorted(payload.model_fields_set)})
    db.commit()
    return proceeding


@router.delete("/{proceeding_id}", status_code=204)
def delete_proceeding(proceeding_id: UUID, context: tuple[User, UUID, Session] = Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    proceeding = find_proceeding(db, user, workspace_id, proceeding_id)
    conflict = "This case has linked records. Move them before deleting the case."
    if has_linked_work(db, proceeding):
        raise HTTPException(status_code=409, detail=conflict)
    db.delete(proceeding)
    audit(db, workspace_id, user.id, "proceeding.deleted", "proceeding", proceeding_id)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail=conflict) from None
