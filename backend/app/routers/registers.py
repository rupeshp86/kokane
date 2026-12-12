from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select

from app.deps import advocate_write_context, workspace_context
from app.models import BailApplication, Document, DocumentLinks, EventDocument, LandRecord
from app.schemas import BailFields, BailRead, LandFields, LandRead
from app.services import as_utc, audit
from app.work_links import lock_workspace, resolve_case, visible_work

land = APIRouter(prefix="/land", tags=["land"])
bail = APIRouter(prefix="/bail", tags=["bail"])


def visible_register(model, user, workspace_id):
    return visible_work(select(model), model, user, workspace_id, model.matter_id)


def record(model, context, record_id):
    user, workspace_id, db = context
    row = db.scalar(visible_register(model, user, workspace_id).where(model.id == record_id))
    if row is None:
        raise HTTPException(404, "Record not found.")
    return row


def list_register(model, context):
    user, workspace_id, db = context
    return list(db.scalars(visible_register(model, user, workspace_id).order_by(model.title, model.id)))


def save_register(model, context, values, required, record_id=None):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    row = record(model, context, record_id) if record_id else model(workspace_id=workspace_id)
    matter_id = resolve_case(db, workspace_id, values.get("matter_id", row.matter_id),
                             values.get("proceeding_id", row.proceeding_id))
    if not matter_id:
        raise HTTPException(422, "Choose a matter.")
    for field in required:
        value = values.get(field, getattr(row, field))
        if value is None or (isinstance(value, str) and not value.strip()):
            raise HTTPException(422, "Complete the required record fields.")
    values["matter_id"] = matter_id
    proceeding_id = values.get("proceeding_id", row.proceeding_id)
    if model is LandRecord and record_id and (matter_id != row.matter_id or proceeding_id != row.proceeding_id):
        documents = list(db.scalars(select(Document).join(DocumentLinks).where(DocumentLinks.land_record_id == record_id)))
        if documents and matter_id != row.matter_id and db.scalar(select(EventDocument.event_id).where(
            EventDocument.document_id.in_([document.id for document in documents]),
        ).limit(1)):
            raise HTTPException(409, "Remove the attachments from their event before moving this land record.")
        for document in documents:
            document.matter_id = matter_id
            document.links.proceeding_id = proceeding_id
    for key, value in values.items():
        setattr(row, key, as_utc(value) if key in ("custody_at", "next_date") else value.strip() if isinstance(value, str) else value)
    db.add(row)
    db.flush()
    action = "updated" if record_id else "created"
    audit(db, workspace_id, user.id, f"{model.__tablename__}.{action}", model.__tablename__, row.id)
    db.commit()
    return row


def delete_register(model, context, record_id):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    row = record(model, context, record_id)
    if model is LandRecord:
        for link in db.scalars(select(DocumentLinks).where(DocumentLinks.land_record_id == record_id)):
            link.land_record_id = None
        db.flush()
    db.delete(row)
    audit(db, workspace_id, user.id, f"{model.__tablename__}.deleted", model.__tablename__, record_id)
    db.commit()


LAND_REQUIRED = ("title", "status", "record_type", "reference", "village")
BAIL_REQUIRED = ("title", "status", "application_type", "proceeding_id")


@land.get("", response_model=list[LandRead])
def list_land(context=Depends(workspace_context)):
    return list_register(LandRecord, context)


@land.get("/{record_id}", response_model=LandRead)
def read_land(record_id: UUID, context=Depends(workspace_context)):
    return record(LandRecord, context, record_id)


@land.post("", response_model=LandRead, status_code=201)
def create_land(payload: LandFields, context=Depends(advocate_write_context)):
    values = payload.model_dump(exclude_unset=True)
    values.setdefault("status", "draft")
    return save_register(LandRecord, context, values, LAND_REQUIRED)


@land.patch("/{record_id}", response_model=LandRead)
def update_land(record_id: UUID, payload: LandFields, context=Depends(advocate_write_context)):
    return save_register(LandRecord, context, payload.model_dump(exclude_unset=True), LAND_REQUIRED, record_id)


@land.delete("/{record_id}", status_code=204)
def delete_land(record_id: UUID, context=Depends(advocate_write_context)):
    delete_register(LandRecord, context, record_id)


@bail.get("", response_model=list[BailRead])
def list_bail(context=Depends(workspace_context)):
    return list_register(BailApplication, context)


@bail.get("/{record_id}", response_model=BailRead)
def read_bail(record_id: UUID, context=Depends(workspace_context)):
    return record(BailApplication, context, record_id)


@bail.post("", response_model=BailRead, status_code=201)
def create_bail(payload: BailFields, context=Depends(advocate_write_context)):
    values = payload.model_dump(exclude_unset=True)
    values.setdefault("status", "preparation")
    return save_register(BailApplication, context, values, BAIL_REQUIRED)


@bail.patch("/{record_id}", response_model=BailRead)
def update_bail(record_id: UUID, payload: BailFields, context=Depends(advocate_write_context)):
    return save_register(BailApplication, context, payload.model_dump(exclude_unset=True), BAIL_REQUIRED, record_id)


@bail.delete("/{record_id}", status_code=204)
def delete_bail(record_id: UUID, context=Depends(advocate_write_context)):
    delete_register(BailApplication, context, record_id)
