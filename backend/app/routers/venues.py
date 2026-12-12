from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.deps import advocate_write_context, workspace_context
from app.models import User, Venue
from app.schemas import VenueCreate, VenueRead, VenueUpdate
from app.services import audit

router = APIRouter(prefix="/venues", tags=["venues"])


def find_venue(db: Session, workspace_id: UUID, venue_id: UUID) -> Venue:
    venue = db.scalar(select(Venue).where(Venue.workspace_id == workspace_id, Venue.id == venue_id))
    if venue is None:
        raise HTTPException(status_code=404, detail="Venue not found.")
    return venue


@router.get("", response_model=list[VenueRead])
def list_venues(context: tuple[User, UUID, Session] = Depends(workspace_context)):
    _, workspace_id, db = context
    return list(db.scalars(select(Venue).where(Venue.workspace_id == workspace_id).order_by(Venue.title)))


@router.get("/{venue_id}", response_model=VenueRead)
def read_venue(venue_id: UUID, context: tuple[User, UUID, Session] = Depends(workspace_context)):
    _, workspace_id, db = context
    return find_venue(db, workspace_id, venue_id)


@router.post("", response_model=VenueRead, status_code=201)
def create_venue(payload: VenueCreate, context: tuple[User, UUID, Session] = Depends(advocate_write_context)):
    user, workspace_id, db = context
    venue = Venue(workspace_id=workspace_id, **payload.model_dump())
    db.add(venue)
    db.flush()
    audit(db, workspace_id, user.id, "venue.created", "venue", venue.id)
    db.commit()
    return venue


@router.patch("/{venue_id}", response_model=VenueRead)
def update_venue(venue_id: UUID, payload: VenueUpdate, context: tuple[User, UUID, Session] = Depends(advocate_write_context)):
    user, workspace_id, db = context
    venue = find_venue(db, workspace_id, venue_id)
    updates = payload.model_dump(exclude_unset=True)
    for key, value in updates.items():
        setattr(venue, key, value)
    audit(db, workspace_id, user.id, "venue.updated", "venue", venue_id, {"fields": list(updates)})
    db.commit()
    return venue
