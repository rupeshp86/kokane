from __future__ import annotations

from uuid import UUID
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.deps import advocate_write_context, workspace_context
from app.models import DocumentLinks, HearingClient, Client, ClientOnboarding, Invoice, Matter, ProceedingClient, User
from app.schemas import ClientCreate, ClientOnboardingFields, ClientRead, ClientUpdate
from app.services import as_utc, audit, ensure_user_in_workspace, now_utc
from app.work_links import lock_workspace


router = APIRouter(prefix="/clients", tags=["clients"])


def update_client_fields(db: Session, client: Client, workspace_id: UUID, values: dict):
    onboarding = {field: values.pop(field) for field in ClientOnboardingFields.model_fields if field in values}
    if onboarding.get("relationship_owner"):
        ensure_user_in_workspace(db, workspace_id, onboarding["relationship_owner"])
    if "consultation_at" in onboarding:
        onboarding["consultation_at"] = as_utc(onboarding["consultation_at"])
    if onboarding:
        if client.onboarding is None:
            client.onboarding = ClientOnboarding()
        for key, value in onboarding.items():
            setattr(client.onboarding, key, value)
    for key, value in values.items():
        setattr(client, key, value)


@router.get("", response_model=list[ClientRead])
def list_clients(search: Optional[str] = Query(default=None), context: tuple[User, UUID, Session] = Depends(workspace_context)) -> list[Client]:
    user, workspace_id, db = context
    query = select(Client).where(Client.workspace_id == workspace_id).order_by(Client.updated_at.desc())
    if search:
        query = query.where(Client.name.ilike(f"%{search.strip()}%"))
    return list(db.scalars(query).all())


@router.post("", response_model=ClientRead, status_code=status.HTTP_201_CREATED)
def create_client(payload: ClientCreate, context: tuple[User, UUID, Session] = Depends(advocate_write_context)) -> Client:
    user, workspace_id, db = context
    client = Client(workspace_id=workspace_id)
    update_client_fields(db, client, workspace_id, payload.model_dump(exclude_unset=True))
    db.add(client)
    db.flush()
    audit(db, workspace_id, user.id, "client.created", "client", client.id)
    db.commit()
    db.refresh(client)
    return client


@router.get("/{client_id}", response_model=ClientRead)
def get_client(client_id: UUID, context: tuple[User, UUID, Session] = Depends(workspace_context)) -> Client:
    _, workspace_id, db = context
    client = db.scalar(select(Client).where(Client.id == client_id, Client.workspace_id == workspace_id))
    if client is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.patch("/{client_id}", response_model=ClientRead)
def update_client(client_id: UUID, payload: ClientUpdate, context: tuple[User, UUID, Session] = Depends(advocate_write_context)) -> Client:
    user, workspace_id, db = context
    client = db.scalar(select(Client).where(Client.id == client_id, Client.workspace_id == workspace_id))
    if client is None:
        raise HTTPException(status_code=404, detail="Client not found")
    update_client_fields(db, client, workspace_id, payload.model_dump(exclude_unset=True))
    client.updated_at = now_utc()
    audit(db, workspace_id, user.id, "client.updated", "client", client.id, {"fields": list(payload.model_dump(exclude_unset=True))})
    db.commit()
    db.refresh(client)
    return client


@router.delete("/{client_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_client(client_id: UUID, context: tuple[User, UUID, Session] = Depends(advocate_write_context)) -> None:
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    client = db.scalar(select(Client).where(Client.id == client_id, Client.workspace_id == workspace_id))
    if client is None:
        raise HTTPException(status_code=404, detail="Client not found")
    conflict = "This client has linked records. Archive the client to keep its history."
    dependencies = (
        select(DocumentLinks.document_id).where(DocumentLinks.client_id == client.id),
        select(HearingClient.hearing_id).where(HearingClient.client_id == client.id),
        select(Matter.id).where(Matter.client_id == client.id),
        select(Invoice.id).where(Invoice.client_id == client.id),
        select(ProceedingClient.proceeding_id).where(ProceedingClient.client_id == client.id),
    )
    if any(db.scalar(query.limit(1)) for query in dependencies):
        raise HTTPException(status_code=409, detail=conflict)
    db.delete(client)
    audit(db, workspace_id, user.id, "client.deleted", "client", client_id)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail=conflict) from None
