from __future__ import annotations

from uuid import UUID
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.deps import advocate_write_context, workspace_context
from app.models import BailApplication, LandRecord, HearingOutcome, CalendarEvent, Client, DiscussionNote, Document, Invoice, Matter, Proceeding, Task, User, UserRole
from app.schemas import MatterCreate, MatterRead, MatterUpdate
from app.work_links import lock_workspace
from app.services import as_utc, audit, ensure_user_in_workspace


router = APIRouter(prefix="/matters", tags=["matters"])


def get_matter(db: Session, workspace_id: UUID, matter_id: UUID, *, include_restricted: bool = True) -> Matter:
    query = select(Matter).where(Matter.id == matter_id, Matter.workspace_id == workspace_id)
    if not include_restricted:
        query = query.where(Matter.restricted.is_(False))
    matter = db.scalar(query)
    if matter is None:
        raise HTTPException(status_code=404, detail="Matter not found")
    return matter


@router.get("", response_model=list[MatterRead])
def list_matters(status_filter: Optional[str] = Query(default=None, alias="status"), context: tuple[User, UUID, Session] = Depends(workspace_context)) -> list[Matter]:
    user, workspace_id, db = context
    query = select(Matter).where(Matter.workspace_id == workspace_id).order_by(Matter.updated_at.desc())
    if user.role != UserRole.MANAGING_ADVOCATE:
        query = query.where(Matter.restricted.is_(False))
    if status_filter and status_filter.strip().lower() != "all":
        val = status_filter.strip().lower().replace(" ", "_").replace("-", "_")
        if val in ("pick_later", "picklater", "deferred"):
            val = "deprioritised"
        elif val in ("disposed", "finished", "decreed", "done"):
            val = "completed"
        elif val in ("stayed", "on_stay"):
            val = "blocked"
        elif val in ("in_progress", "running", "live"):
            val = "active"
        elif val in ("waiting", "listed"):
            val = "pending"
        query = query.where(Matter.status == val)
    return list(db.scalars(query).all())


@router.post("", response_model=MatterRead, status_code=status.HTTP_201_CREATED)
def create_matter(payload: MatterCreate, context: tuple[User, UUID, Session] = Depends(advocate_write_context)) -> Matter:
    user, workspace_id, db = context
    client = db.scalar(select(Client).where(Client.id == payload.client_id, Client.workspace_id == workspace_id))
    if client is None:
        raise HTTPException(status_code=422, detail="client_id must belong to the current workspace")
    if payload.lead_advocate_id:
        ensure_user_in_workspace(db, workspace_id, payload.lead_advocate_id)
    values = payload.model_dump()
    values["next_date"] = as_utc(values.get("next_date"))
    matter = Matter(workspace_id=workspace_id, **values)
    db.add(matter)
    db.flush()
    audit(db, workspace_id, user.id, "matter.created", "matter", matter.id)
    db.commit()
    db.refresh(matter)
    return matter


@router.get("/{matter_id}", response_model=MatterRead)
def read_matter(matter_id: UUID, context: tuple[User, UUID, Session] = Depends(workspace_context)) -> Matter:
    user, workspace_id, db = context
    return get_matter(db, workspace_id, matter_id, include_restricted=user.role == UserRole.MANAGING_ADVOCATE)


@router.patch("/{matter_id}", response_model=MatterRead)
def update_matter(matter_id: UUID, payload: MatterUpdate, context: tuple[User, UUID, Session] = Depends(advocate_write_context)) -> Matter:
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    matter = get_matter(db, workspace_id, matter_id)
    if payload.lead_advocate_id:
        ensure_user_in_workspace(db, workspace_id, payload.lead_advocate_id)
    values = payload.model_dump(exclude_unset=True)
    if "next_date" in values:
        values["next_date"] = as_utc(values["next_date"])
    for key, value in values.items():
        setattr(matter, key, value)
    audit(db, workspace_id, user.id, "matter.updated", "matter", matter.id, {"fields": list(payload.model_dump(exclude_unset=True))})
    db.commit()
    db.refresh(matter)
    return matter


@router.delete("/{matter_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_matter(matter_id: UUID, context: tuple[User, UUID, Session] = Depends(advocate_write_context)) -> None:
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    matter = db.scalar(select(Matter).where(Matter.id == matter_id, Matter.workspace_id == workspace_id))
    if matter is None:
        raise HTTPException(status_code=404, detail="Matter not found")
    conflict = "This matter has linked records. Close the matter to keep its history."
    for model in (Proceeding, Task, Document, DiscussionNote, CalendarEvent, Invoice, LandRecord, BailApplication, HearingOutcome):
        if db.scalar(select(model.id).where(model.matter_id == matter.id).limit(1)):
            raise HTTPException(status_code=409, detail=conflict)
    db.delete(matter)
    audit(db, workspace_id, user.id, "matter.deleted", "matter", matter_id)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail=conflict) from None
