from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select

from app.deps import advocate_write_context, workspace_context
from app.models import Client, Invoice, InvoiceKind, InvoiceStatus, Matter, UserRole
from app.schemas import InvoiceCreate, InvoiceRead, InvoiceUpdate
from app.services import as_utc, audit
from app.work_links import lock_workspace, resolve_case

router = APIRouter(prefix="/finance", tags=["finance"])


def finance_access(context=Depends(workspace_context)):
    if context[0].role not in (UserRole.MANAGING_ADVOCATE, UserRole.ACCOUNTS):
        raise HTTPException(403, "Finance access is required.")
    return context


def find_invoice(db, workspace_id, invoice_id):
    entry = db.scalar(select(Invoice).where(Invoice.workspace_id == workspace_id, Invoice.id == invoice_id))
    if entry is None:
        raise HTTPException(404, "Finance entry not found.")
    return entry


def apply_invoice(db, entry, values):
    matter_id = resolve_case(db, entry.workspace_id, values.get("matter_id", entry.matter_id), None)
    client_id = values.get("client_id", entry.client_id)
    if matter_id:
        linked_client = db.get(Matter, matter_id).client_id
        if "client_id" in values and client_id not in (None, linked_client):
            raise HTTPException(422, "Choose the client assigned to this matter.")
        client_id = linked_client
    if client_id and not db.scalar(select(Client.id).where(Client.id == client_id, Client.workspace_id == entry.workspace_id)):
        raise HTTPException(422, "Choose a client in this workspace.")
    for field in ("title", "invoice_number", "status", "kind", "amount"):
        value = values.get(field, getattr(entry, field))
        if value is None or (isinstance(value, str) and not value.strip()):
            raise HTTPException(422, "Complete the required finance fields.")
    status = values.get("status", entry.status)
    if values.get("kind", entry.kind) == InvoiceKind.QUOTE and status not in (
        InvoiceStatus.DRAFT, InvoiceStatus.ISSUED, InvoiceStatus.CANCELLED,
    ):
        raise HTTPException(422, "Choose Draft, Issued or Cancelled for a quote.")
    values["paid_at"] = as_utc(values.get("paid_at", entry.paid_at)) if status == InvoiceStatus.PAID else None
    if "due_date" in values:
        values["due_date"] = as_utc(values["due_date"])
    values.update(matter_id=matter_id, client_id=client_id)
    for key, value in values.items():
        setattr(entry, key, value.strip() if isinstance(value, str) and not isinstance(value, (InvoiceKind, InvoiceStatus)) else value)


@router.get("/invoices", response_model=list[InvoiceRead])
def list_invoices(kind: Optional[InvoiceKind] = None, status_filter: Optional[InvoiceStatus] = Query(default=None, alias="status"),
                  context=Depends(finance_access)):
    _, workspace_id, db = context
    query = select(Invoice).where(Invoice.workspace_id == workspace_id).order_by(Invoice.created_at.desc())
    if kind:
        query = query.where(Invoice.kind == kind)
    if status_filter:
        query = query.where(Invoice.status == status_filter)
    return list(db.scalars(query))


@router.post("/invoices", response_model=InvoiceRead, status_code=201)
def create_invoice(payload: InvoiceCreate, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    entry = Invoice(workspace_id=workspace_id)
    apply_invoice(db, entry, payload.model_dump())
    db.add(entry)
    db.flush()
    audit(db, workspace_id, user.id, "invoice.created", "invoice", entry.id)
    db.commit()
    return entry


@router.get("/invoices/{invoice_id}", response_model=InvoiceRead)
def get_invoice(invoice_id: UUID, context=Depends(finance_access)):
    _, workspace_id, db = context
    return find_invoice(db, workspace_id, invoice_id)


@router.patch("/invoices/{invoice_id}", response_model=InvoiceRead)
def update_invoice(invoice_id: UUID, payload: InvoiceUpdate, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    entry = find_invoice(db, workspace_id, invoice_id)
    apply_invoice(db, entry, payload.model_dump(exclude_unset=True))
    audit(db, workspace_id, user.id, "invoice.updated", "invoice", invoice_id)
    db.commit()
    return entry


@router.delete("/invoices/{invoice_id}", status_code=204)
def delete_invoice(invoice_id: UUID, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    db.delete(find_invoice(db, workspace_id, invoice_id))
    audit(db, workspace_id, user.id, "invoice.deleted", "invoice", invoice_id)
    db.commit()
