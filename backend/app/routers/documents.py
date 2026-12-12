from __future__ import annotations

import hashlib
from pathlib import Path
from typing import Optional
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import select

from app.core.config import get_settings
from app.deps import advocate_write_context, workspace_context
from app.models import CalendarEvent, CalendarEventDetails, Client, Document, DocumentLinks, DocumentState, EventDocument, HearingOutcome, LandRecord
from app.schemas import DocumentRead, DocumentUpdate, DocumentViewer
from app.services import audit, storage_path
from app.work_links import lock_workspace, resolve_case, visible_work

router = APIRouter(prefix="/documents", tags=["documents"])
ALLOWED_MIME = {
    "application/pdf", "image/jpeg", "image/png", "image/webp", "text/plain", "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}
LINK_FIELDS = ("client_id", "proceeding_id", "hearing_id", "land_record_id")


def visible_documents(user, workspace_id):
    return visible_work(select(Document), Document, user, workspace_id, Document.matter_id)


def find_document(db, user, workspace_id, document_id):
    document = db.scalar(visible_documents(user, workspace_id).where(Document.id == document_id))
    if document is None:
        raise HTTPException(404, "Document not found")
    return document


def serialize(document):
    fields = {column.name: getattr(document, column.name) for column in Document.__table__.columns}
    return DocumentRead.model_validate({**fields, **{key: getattr(document.links, key, None) for key in LINK_FIELDS}})


def update_links(db, document, matter_id, links, *, require_target):
    workspace_id = document.workspace_id
    owner = db.get(HearingOutcome, links["hearing_id"]) if links["hearing_id"] else None
    land = db.get(LandRecord, links["land_record_id"]) if links["land_record_id"] else None
    if links["hearing_id"] and (owner is None or owner.workspace_id != workspace_id):
        raise HTTPException(422, "Choose an existing hearing in this workspace.")
    if links["land_record_id"] and (land is None or land.workspace_id != workspace_id):
        raise HTTPException(422, "Choose a land record in this workspace.")
    if owner and land:
        raise HTTPException(422, "Choose a hearing or a land record for this attachment.")
    target = owner or land
    if target:
        if matter_id not in (None, target.matter_id) or links["proceeding_id"] not in (None, target.proceeding_id):
            raise HTTPException(422, "Keep this attachment on its original matter and case.")
        matter_id, links["proceeding_id"] = target.matter_id, target.proceeding_id
    matter_id = resolve_case(db, workspace_id, matter_id, links["proceeding_id"])
    client_id = links["client_id"]
    if client_id and (matter_id or not db.scalar(select(Client.id).where(Client.id == client_id, Client.workspace_id == workspace_id))):
        raise HTTPException(422, "Choose one place to link this file in this workspace.")
    if require_target and not (matter_id or client_id):
        raise HTTPException(422, "Link this file to a client, matter or case.")
    if document.id and matter_id != document.matter_id and db.scalar(select(EventDocument.event_id).where(
        EventDocument.document_id == document.id,
    ).limit(1)):
        raise HTTPException(409, "Remove this file from the event's required documents before moving it.")
    document.matter_id = matter_id
    if any(links.values()) or document.links:
        if document.links is None:
            document.links = DocumentLinks()
        for field, value in links.items():
            setattr(document.links, field, value)


@router.get("", response_model=list[DocumentRead])
def list_documents(context=Depends(workspace_context)):
    user, workspace_id, db = context
    return [serialize(item) for item in db.scalars(visible_documents(user, workspace_id).order_by(Document.created_at.desc()))]


@router.post("/upload", response_model=DocumentRead, status_code=201)
def upload_document(
    file: UploadFile = File(...), name: Optional[str] = Form(default=None), matter_id: Optional[UUID] = Form(default=None), client_id: Optional[UUID] = Form(default=None),
    proceeding_id: Optional[UUID] = Form(default=None), hearing_id: Optional[UUID] = Form(default=None),
    land_record_id: Optional[UUID] = Form(default=None), attach_event_id: Optional[UUID] = Form(default=None),
    state: DocumentState = Form(default=DocumentState.REVIEW), require_link: bool = Form(default=False), context=Depends(advocate_write_context),
):
    user, workspace_id, db = context
    if file.content_type not in ALLOWED_MIME:
        raise HTTPException(415, "Choose a supported document format.")
    limit = get_settings().max_upload_mb
    data = file.file.read(limit * 1024 * 1024 + 1)
    if not data:
        raise HTTPException(422, "Choose a nonempty file.")
    if len(data) > limit * 1024 * 1024:
        raise HTTPException(413, f"File exceeds {limit} MB limit.")
    orig_name = Path((file.filename or "Untitled document").replace("\\", "/")).name
    if name and name.strip():
        chosen_name = name.strip()
        orig_ext = Path(orig_name).suffix
        if orig_ext and not Path(chosen_name).suffix:
            chosen_name = f"{chosen_name}{orig_ext}"
        doc_name = chosen_name
    else:
        doc_name = orig_name
    if len(doc_name) > 300 or doc_name in ("", ".", ".."):
        raise HTTPException(422, "Choose a file with a valid name of up to 300 characters.")
    storage_key = f"{workspace_id}/{uuid4()}"
    lock_workspace(db, workspace_id)
    extracted_text = None
    if file.content_type == "text/plain":
        try:
            extracted_text = data.decode("utf-8", errors="ignore")[:10000]
        except Exception:
            extracted_text = None
    document = Document(
        workspace_id=workspace_id, uploaded_by_id=user.id, name=doc_name, state=state, mime_type=file.content_type,
        storage_key=storage_key, checksum=hashlib.sha256(data).hexdigest(), size_bytes=len(data),
        extracted_text=extracted_text,
    )
    update_links(db, document, matter_id, dict(client_id=client_id, proceeding_id=proceeding_id,
        hearing_id=hearing_id, land_record_id=land_record_id), require_target=require_link)
    event = db.get(CalendarEvent, attach_event_id) if attach_event_id else None
    if attach_event_id and (not event or not document.matter_id or event.workspace_id != workspace_id or event.matter_id != document.matter_id):
        raise HTTPException(422, "Keep this file in its event's matter.")
    db.add(document)
    db.flush()
    if event:
        if event.details is None:
            event.details = CalendarEventDetails()
        event.details.required_documents.append(EventDocument(document_id=document.id))
    audit(db, workspace_id, user.id, "document.uploaded", "document", document.id, {"checksum": document.checksum})
    destination = storage_path(storage_key)
    try:
        destination.parent.mkdir(parents=True, exist_ok=True)
        with destination.open("xb") as stream:
            stream.write(data)
        db.commit()
    except Exception:
        db.rollback()
        destination.unlink(missing_ok=True)
        raise
    return serialize(document)


@router.get("/{document_id}", response_model=DocumentRead)
def read_document(document_id: UUID, context=Depends(workspace_context)):
    user, workspace_id, db = context
    return serialize(find_document(db, user, workspace_id, document_id))


@router.patch("/{document_id}", response_model=DocumentRead)
def update_document(document_id: UUID, payload: DocumentUpdate, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    document = find_document(db, user, workspace_id, document_id)
    values = payload.model_dump(exclude_unset=True)
    if "name" in values and values["name"]:
        doc_name = values["name"].strip()
        if len(doc_name) > 300 or doc_name in ("", ".", ".."):
            raise HTTPException(422, "Choose a file with a valid name of up to 300 characters.")
        document.name = doc_name
    if "state" in values:
        if payload.state is None:
            raise HTTPException(422, "Choose a document state.")
        document.state = payload.state
    if {"matter_id", "client_id", "proceeding_id"} & values.keys():
        links = {key: values.get(key, getattr(document.links, key, None)) for key in LINK_FIELDS}
        if (links["hearing_id"] or links["land_record_id"]) and (
            values.get("matter_id", document.matter_id) != document.matter_id or
            links["proceeding_id"] != getattr(document.links, "proceeding_id", None) or links["client_id"]
        ):
            raise HTTPException(422, "This attachment keeps its original matter and case.")
        target_matter = values.get("matter_id") if "matter_id" in values else document.matter_id
        update_links(db, document, target_matter, links, require_target=False)
    audit(db, workspace_id, user.id, "document.updated", "document", document.id, {"fields": list(values)})
    db.commit()
    return serialize(document)


@router.delete("/{document_id}", status_code=204)
def delete_document(document_id: UUID, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    document = find_document(db, user, workspace_id, document_id)
    storage_file = storage_path(document.storage_key)
    audit(db, workspace_id, user.id, "document.deleted", "document", document.id, {"name": document.name})
    db.delete(document)
    db.commit()
    try:
        storage_file.unlink(missing_ok=True)
    except Exception:
        pass
    return None


@router.get("/{document_id}/viewer", response_model=DocumentViewer)
def document_viewer(document_id: UUID, context=Depends(workspace_context)):
    user, workspace_id, db = context
    document = find_document(db, user, workspace_id, document_id)
    return DocumentViewer(
        document=serialize(document), content_url=f"/api/v1/documents/{document.id}/content",
        can_preview=document.mime_type in {"application/pdf", "image/jpeg", "image/png", "image/webp", "text/plain"},
        text_preview=document.extracted_text[:2000] if document.extracted_text else None,
    )


@router.get("/{document_id}/download")
@router.get("/{document_id}/content")
def document_content(document_id: UUID, context=Depends(workspace_context)):
    user, workspace_id, db = context
    document = find_document(db, user, workspace_id, document_id)
    path = storage_path(document.storage_key)
    if not path.is_file():
        raise HTTPException(404, "Stored file is missing.")
    return FileResponse(path, media_type=document.mime_type, filename=document.name,
                        headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"})
