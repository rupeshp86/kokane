from __future__ import annotations

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.deps import workspace_context
from app.models import AuditLog, User, UserRole
from app.schemas import AuditLogCreate, AuditLogRead
from app.services import as_utc, audit

router = APIRouter(prefix="/audit", tags=["audit"])


@router.get("/logs", response_model=list[AuditLogRead])
def list_audit_logs(
    action: Optional[str] = None,
    entity_type: Optional[str] = None,
    limit: int = Query(default=100, ge=1, le=500),
    context=Depends(workspace_context)
) -> list[AuditLogRead]:
    user, workspace_id, db = context
    query = select(AuditLog).where(AuditLog.workspace_id == workspace_id)
    if action:
        query = query.where(AuditLog.action == action)
    if entity_type:
        query = query.where(AuditLog.entity_type == entity_type)
    query = query.order_by(AuditLog.created_at.desc()).limit(limit)

    logs = db.scalars(query).all()

    # Pre-fetch users for actor information
    actor_ids = {l.actor_id for l in logs if l.actor_id}
    users_map = {}
    if actor_ids:
        users = db.scalars(select(User).where(User.id.in_(actor_ids))).all()
        users_map = {u.id: u for u in users}

    result = []
    for l in logs:
        actor = users_map.get(l.actor_id)
        result.append(
            AuditLogRead(
                id=l.id,
                workspace_id=l.workspace_id,
                actor_id=l.actor_id,
                actor_name=actor.full_name if actor else None,
                actor_email=actor.email if actor else None,
                actor_role=actor.role.value if actor and actor.role else None,
                action=l.action,
                entity_type=l.entity_type,
                entity_id=l.entity_id,
                metadata_json=l.metadata_json or {},
                created_at=as_utc(l.created_at)
            )
        )
    return result


@router.post("/logs", response_model=AuditLogRead, status_code=status.HTTP_201_CREATED)
def record_audit_log(
    payload: AuditLogCreate,
    context=Depends(workspace_context)
) -> AuditLogRead:
    user, workspace_id, db = context
    parsed_uuid = None
    meta = dict(payload.metadata_json or {})
    if payload.entity_id is not None:
        if isinstance(payload.entity_id, UUID):
            parsed_uuid = payload.entity_id
        else:
            try:
                parsed_uuid = UUID(str(payload.entity_id))
            except (ValueError, TypeError):
                meta["entity_id"] = str(payload.entity_id)

    entry = AuditLog(
        workspace_id=workspace_id,
        actor_id=user.id,
        action=payload.action,
        entity_type=payload.entity_type,
        entity_id=parsed_uuid,
        metadata_json=meta
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return AuditLogRead(
        id=entry.id,
        workspace_id=entry.workspace_id,
        actor_id=entry.actor_id,
        actor_name=user.full_name,
        actor_email=user.email,
        actor_role=user.role.value if user.role else None,
        action=entry.action,
        entity_type=entry.entity_type,
        entity_id=entry.entity_id,
        metadata_json=entry.metadata_json or {},
        created_at=as_utc(entry.created_at)
    )
