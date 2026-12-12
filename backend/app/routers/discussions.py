from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_, select

from app.deps import advocate_write_context, workspace_context
from app.models import DiscussionCase, DiscussionNote, Matter, NoteVisibility, Task, UserRole
from app.schemas import DiscussionCreate, DiscussionRead, DiscussionUpdate
from app.services import audit
from app.work_links import lock_workspace, resolve_case, visible_work

router = APIRouter(prefix="/discussions", tags=["discussions"])


def visible_notes(user, workspace_id):
    query = visible_work(select(DiscussionNote), DiscussionNote, user, workspace_id, DiscussionNote.matter_id)
    if user.role == UserRole.MANAGING_ADVOCATE:
        return query
    assigned = select(Matter.id).where(Matter.workspace_id == workspace_id, Matter.lead_advocate_id == user.id)
    tasks = select(Task.matter_id).where(Task.workspace_id == workspace_id, Task.owner_id == user.id)
    return query.where(or_(
        DiscussionNote.author_id == user.id, DiscussionNote.visibility == NoteVisibility.WORKSPACE,
        (DiscussionNote.visibility == NoteVisibility.ASSIGNED_TEAM)
        & (DiscussionNote.matter_id.in_(assigned) | DiscussionNote.matter_id.in_(tasks)),
    ))


def find_note(db, user, workspace_id, note_id):
    note = db.scalar(visible_notes(user, workspace_id).where(DiscussionNote.id == note_id))
    if note is None:
        raise HTTPException(404, "Discussion note not found.")
    return note


def apply_note(db, note, values):
    case = values.pop("proceeding_id", note.proceeding_id)
    values["matter_id"] = resolve_case(db, note.workspace_id, values.get("matter_id", note.matter_id), case)
    for key, value in values.items():
        if key in ("title", "body", "visibility") and (value is None or not str(value).strip()):
            raise HTTPException(422, "Enter a title, note and visibility.")
        setattr(note, key, value)
    if case is None:
        note.case_link = None
    elif note.case_link:
        note.case_link.proceeding_id = case
    else:
        note.case_link = DiscussionCase(proceeding_id=case)


@router.get("", response_model=list[DiscussionRead])
def list_discussions(context=Depends(workspace_context)):
    user, workspace_id, db = context
    return list(db.scalars(visible_notes(user, workspace_id).order_by(DiscussionNote.created_at.desc())))


@router.post("", response_model=DiscussionRead, status_code=201)
def create_discussion(payload: DiscussionCreate, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    note = DiscussionNote(workspace_id=workspace_id, author_id=user.id)
    apply_note(db, note, payload.model_dump())
    db.add(note)
    db.flush()
    audit(db, workspace_id, user.id, "discussion.created", "discussion", note.id)
    db.commit()
    return note


@router.get("/{note_id}", response_model=DiscussionRead)
def read_discussion(note_id: UUID, context=Depends(workspace_context)):
    user, workspace_id, db = context
    return find_note(db, user, workspace_id, note_id)


@router.patch("/{note_id}", response_model=DiscussionRead)
def update_discussion(note_id: UUID, payload: DiscussionUpdate, context=Depends(advocate_write_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    note = find_note(db, user, workspace_id, note_id)
    apply_note(db, note, payload.model_dump(exclude_unset=True))
    audit(db, workspace_id, user.id, "discussion.updated", "discussion", note.id)
    db.commit()
    return note
