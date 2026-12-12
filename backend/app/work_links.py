from typing import Optional
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.models import Matter, Proceeding, User, UserRole, Workspace


def lock_workspace(db: Session, workspace_id: UUID) -> None:
    # Serialize relationship changes, including concurrent completion and rescheduling.
    db.execute(update(Workspace).where(Workspace.id == workspace_id).values(id=Workspace.id))


def visible_work(query, model, user: User, workspace_id: UUID, matter_id):
    query = query.where(model.workspace_id == workspace_id)
    if user.role != UserRole.MANAGING_ADVOCATE:
        restricted = select(Matter.id).where(Matter.workspace_id == workspace_id, Matter.restricted.is_(True))
        query = query.where(matter_id.is_(None) | matter_id.not_in(restricted))
    return query


def resolve_case(db: Session, workspace_id: UUID, matter_id: Optional[UUID], proceeding_id: Optional[UUID]) -> Optional[UUID]:
    if proceeding_id is not None:
        matter = db.scalar(select(Proceeding.matter_id).where(
            Proceeding.id == proceeding_id, Proceeding.workspace_id == workspace_id,
        ))
        if matter is None or (matter_id is not None and matter != matter_id):
            raise HTTPException(422, "Choose a case from the selected matter in this workspace.")
        matter_id = matter
    if matter_id is not None and db.scalar(select(Matter.id).where(
        Matter.id == matter_id, Matter.workspace_id == workspace_id,
    )) is None:
        raise HTTPException(422, "Choose a matter in this workspace.")
    return matter_id
