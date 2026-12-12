from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum as PyEnum
from typing import Any, Optional
from uuid import UUID, uuid4

from sqlalchemy import Boolean, DateTime, Enum as SAEnum, ForeignKey, Index, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class UserRole(str, PyEnum):
    MANAGING_ADVOCATE = "managing_advocate"
    ASSOCIATE = "associate"
    PARALEGAL = "paralegal"
    ACCOUNTS = "accounts"


class ClientStatus(str, PyEnum):
    ACTIVE = "active"
    PROSPECTIVE = "prospective"
    ARCHIVED = "archived"


class MatterStatus(str, PyEnum):
    ACTIVE = "active"
    PENDING = "pending"
    BLOCKED = "blocked"
    DEPRIORITISED = "deprioritised"
    ON_HOLD = "on_hold"
    COMPLETED = "completed"
    CLOSED = "closed"
    ARCHIVED = "archived"


class TaskStatus(str, PyEnum):
    PLANNED = "planned"
    IN_PROGRESS = "in_progress"
    REVIEW = "review"
    BLOCKED = "blocked"
    COMPLETED = "completed"


class Priority(str, PyEnum):
    NORMAL = "normal"
    HIGH = "high"
    CRITICAL = "critical"


class CalendarEventKind(str, PyEnum):
    HEARING = "hearing"
    OFFICE_VISIT = "office_visit"
    FOCUS_BLOCK = "focus_block"
    DEADLINE = "deadline"


class CalendarEventStatus(str, PyEnum):
    CONFIRMED = "confirmed"
    TENTATIVE = "tentative"
    AWAITED = "awaited"


class DocumentState(str, PyEnum):
    DRAFT = "draft"
    REVIEW = "review"
    APPROVED = "approved"
    FINAL = "final"
    ARCHIVED = "archived"


class NoteVisibility(str, PyEnum):
    MANAGING_ADVOCATE = "managing_advocate"
    ASSIGNED_TEAM = "assigned_team"
    WORKSPACE = "workspace"


class Workspace(Base):
    __tablename__ = "workspaces"
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class User(Base):
    __tablename__ = "users"
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(160), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(512), nullable=False)
    role: Mapped[UserRole] = mapped_column(SAEnum(UserRole, name="user_role"), nullable=False, default=UserRole.ASSOCIATE)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class UserPhoto(Base):
    __tablename__ = "user_photos"
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    jpeg_data: Mapped[str] = mapped_column(Text, nullable=False)


class PushDevice(Base):
    __tablename__ = "push_devices"
    installation_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), index=True, nullable=False)


class PushDelivery(Base):
    __tablename__ = "push_deliveries"
    installation_id: Mapped[str] = mapped_column(ForeignKey("push_devices.installation_id", ondelete="CASCADE"), primary_key=True)
    reminder_key: Mapped[str] = mapped_column(String(180), primary_key=True)
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class WorkspaceMembership(Base):
    __tablename__ = "workspace_memberships"
    __table_args__ = (UniqueConstraint("workspace_id", "user_id", name="uq_workspace_member"),)
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role: Mapped[UserRole] = mapped_column(SAEnum(UserRole, name="membership_role"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class AuthSession(Base):
    __tablename__ = "auth_sessions"
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    refresh_token_hash: Mapped[str] = mapped_column(String(128), unique=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class TeamInvitation(Base):
    __tablename__ = "team_invitations"
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    token_hash: Mapped[Optional[str]] = mapped_column(String(128), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class Client(Base):
    __tablename__ = "clients"
    __table_args__ = (Index("ix_clients_workspace_name", "workspace_id", "name"),)
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    email: Mapped[Optional[str]] = mapped_column(String(320))
    phone: Mapped[Optional[str]] = mapped_column(String(40))
    preferred_language: Mapped[str] = mapped_column(String(40), default="English", nullable=False)
    status: Mapped[ClientStatus] = mapped_column(SAEnum(ClientStatus, name="client_status"), default=ClientStatus.ACTIVE, nullable=False)
    address: Mapped[Optional[str]] = mapped_column(Text)
    city: Mapped[Optional[str]] = mapped_column(String(100))
    state: Mapped[Optional[str]] = mapped_column(String(100), default="Maharashtra")
    pincode: Mapped[Optional[str]] = mapped_column(String(20))
    client_type: Mapped[Optional[str]] = mapped_column(String(50), default="individual")
    pan_number: Mapped[Optional[str]] = mapped_column(String(30))
    aadhaar_number: Mapped[Optional[str]] = mapped_column(String(30))
    gstin: Mapped[Optional[str]] = mapped_column(String(30))
    emergency_contact: Mapped[Optional[str]] = mapped_column(String(150))
    physical_file_location: Mapped[Optional[str]] = mapped_column(String(120))
    notes: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    onboarding: Mapped[Optional[ClientOnboarding]] = relationship(cascade="all, delete-orphan", lazy="selectin")


class ClientOnboarding(Base):
    __tablename__ = "client_onboarding"
    client_id: Mapped[UUID] = mapped_column(ForeignKey("clients.id", ondelete="CASCADE"), primary_key=True)
    intake_stage: Mapped[Optional[str]] = mapped_column(String(40))
    conflict_status: Mapped[Optional[str]] = mapped_column(String(40))
    relationship_owner: Mapped[Optional[UUID]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    consultation_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    engagement_scope: Mapped[Optional[str]] = mapped_column(Text)


class Matter(Base):
    __tablename__ = "matters"
    __table_args__ = (Index("ix_matters_workspace_status", "workspace_id", "status"),)
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    client_id: Mapped[UUID] = mapped_column(ForeignKey("clients.id", ondelete="RESTRICT"), nullable=False, index=True)
    lead_advocate_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    practice_area: Mapped[str] = mapped_column(String(120), nullable=False)
    status: Mapped[MatterStatus] = mapped_column(SAEnum(MatterStatus, name="matter_status"), default=MatterStatus.ACTIVE, nullable=False)
    priority: Mapped[Priority] = mapped_column(SAEnum(Priority, name="matter_priority"), default=Priority.NORMAL, nullable=False)
    restricted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    next_action: Mapped[Optional[str]] = mapped_column(String(300))
    next_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    case_type: Mapped[Optional[str]] = mapped_column(String(100))
    current_stage: Mapped[Optional[str]] = mapped_column(String(100))
    court_forum: Mapped[Optional[str]] = mapped_column(String(200))
    opponent_name: Mapped[Optional[str]] = mapped_column(String(200))
    case_number: Mapped[Optional[str]] = mapped_column(String(120))
    case_details: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class Proceeding(Base):
    __tablename__ = "proceedings"
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    matter_id: Mapped[UUID] = mapped_column(ForeignKey("matters.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    reference: Mapped[Optional[str]] = mapped_column(String(120))
    forum: Mapped[str] = mapped_column(String(220), nullable=False)
    location: Mapped[Optional[str]] = mapped_column(String(200))
    status: Mapped[str] = mapped_column(String(80), default="active", nullable=False)
    next_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    details: Mapped[Optional[ProceedingDetails]] = relationship(cascade="all, delete-orphan", lazy="selectin")
    additional_clients: Mapped[list[ProceedingClient]] = relationship(cascade="all, delete-orphan", lazy="selectin")

    @property
    def additional_client_ids(self) -> list[UUID]:
        return [item.client_id for item in self.additional_clients]


class Venue(Base):
    __tablename__ = "venues"
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    venue_type: Mapped[str] = mapped_column(String(40), nullable=False)
    location: Mapped[str] = mapped_column(String(500), nullable=False)
    district: Mapped[Optional[str]] = mapped_column(String(120))
    phone: Mapped[Optional[str]] = mapped_column(String(40))
    map_url: Mapped[Optional[str]] = mapped_column(String(2048))
    status: Mapped[str] = mapped_column(String(20), default="active", nullable=False)


class ProceedingDetails(Base):
    __tablename__ = "proceeding_details"
    proceeding_id: Mapped[UUID] = mapped_column(ForeignKey("proceedings.id", ondelete="CASCADE"), primary_key=True)
    venue_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("venues.id", ondelete="RESTRICT"), index=True)
    short_name: Mapped[Optional[str]] = mapped_column(String(200))


class ProceedingClient(Base):
    __tablename__ = "proceeding_clients"
    proceeding_id: Mapped[UUID] = mapped_column(ForeignKey("proceedings.id", ondelete="CASCADE"), primary_key=True)
    client_id: Mapped[UUID] = mapped_column(ForeignKey("clients.id", ondelete="RESTRICT"), primary_key=True, index=True)


class Task(Base):
    __tablename__ = "tasks"
    __table_args__ = (Index("ix_tasks_workspace_status_due", "workspace_id", "status", "due_at"),)
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    matter_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("matters.id", ondelete="SET NULL"), index=True)
    owner_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    status: Mapped[TaskStatus] = mapped_column(SAEnum(TaskStatus, name="task_status"), default=TaskStatus.PLANNED, nullable=False)
    priority: Mapped[Priority] = mapped_column(SAEnum(Priority, name="task_priority"), default=Priority.NORMAL, nullable=False)
    due_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    details: Mapped[Optional[TaskDetails]] = relationship(
        foreign_keys="TaskDetails.task_id", cascade="all, delete-orphan", lazy="selectin"
    )


class TaskDependency(Base):
    __tablename__ = "task_dependencies"
    __table_args__ = (UniqueConstraint("task_id", "depends_on_id", name="uq_task_dependency"),)
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    task_id: Mapped[UUID] = mapped_column(ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    depends_on_id: Mapped[UUID] = mapped_column(ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class TaskReminder(Base):
    __tablename__ = "task_reminders"
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    task_id: Mapped[UUID] = mapped_column(ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    remind_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    channel: Mapped[str] = mapped_column(String(30), default="in_app", nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))


class CalendarEvent(Base):
    __tablename__ = "calendar_events"
    __table_args__ = (Index("ix_calendar_workspace_start", "workspace_id", "starts_at"),)
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    matter_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("matters.id", ondelete="SET NULL"), index=True)
    proceeding_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("proceedings.id", ondelete="SET NULL"), index=True)
    owner_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    detail: Mapped[Optional[str]] = mapped_column(String(500))
    kind: Mapped[CalendarEventKind] = mapped_column(SAEnum(CalendarEventKind, name="calendar_event_kind"), nullable=False)
    status: Mapped[CalendarEventStatus] = mapped_column(SAEnum(CalendarEventStatus, name="calendar_event_status"), default=CalendarEventStatus.CONFIRMED, nullable=False)
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    reminder_minutes: Mapped[Optional[int]] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    details: Mapped[Optional[CalendarEventDetails]] = relationship(cascade="all, delete-orphan", lazy="selectin")


class TaskDetails(Base):
    __tablename__ = "task_details"
    task_id: Mapped[UUID] = mapped_column(ForeignKey("tasks.id", ondelete="CASCADE"), primary_key=True)
    proceeding_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("proceedings.id", ondelete="RESTRICT"), index=True)
    parent_task_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("tasks.id", ondelete="RESTRICT"), index=True)
    event_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("calendar_events.id", ondelete="RESTRICT"), index=True)
    hearing_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("hearing_outcomes.id", ondelete="RESTRICT"), unique=True)
    blocker_reason: Mapped[Optional[str]] = mapped_column(Text)


class CalendarEventDetails(Base):
    __tablename__ = "calendar_event_details"
    event_id: Mapped[UUID] = mapped_column(ForeignKey("calendar_events.id", ondelete="CASCADE"), primary_key=True)
    venue_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("venues.id", ondelete="RESTRICT"))
    hearing_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("hearing_outcomes.id", ondelete="RESTRICT"), unique=True)
    room: Mapped[Optional[str]] = mapped_column(String(200))
    agenda: Mapped[Optional[str]] = mapped_column(Text)
    checklist: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    required_documents: Mapped[list[EventDocument]] = relationship(cascade="all, delete-orphan", lazy="selectin")

    @property
    def required_document_ids(self) -> list[UUID]:
        return [link.document_id for link in self.required_documents]


class EventDocument(Base):
    __tablename__ = "event_documents"
    event_id: Mapped[UUID] = mapped_column(ForeignKey("calendar_event_details.event_id", ondelete="CASCADE"), primary_key=True)
    document_id: Mapped[UUID] = mapped_column(ForeignKey("documents.id", ondelete="RESTRICT"), primary_key=True, index=True)


class HearingOutcome(Base):
    __tablename__ = "hearing_outcomes"
    __table_args__ = (UniqueConstraint("workspace_id", "request_id", name="uq_hearing_workspace_request"),)
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    proceeding_id: Mapped[UUID] = mapped_column(ForeignKey("proceedings.id", ondelete="RESTRICT"), nullable=False, index=True)
    matter_id: Mapped[UUID] = mapped_column(ForeignKey("matters.id", ondelete="RESTRICT"), nullable=False, index=True)
    event_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("calendar_events.id", ondelete="RESTRICT"), unique=True)
    request_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False, default=uuid4)
    held_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    result: Mapped[Optional[str]] = mapped_column(String(40))
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    directions: Mapped[Optional[str]] = mapped_column(Text)
    status: Mapped[CalendarEventStatus] = mapped_column(SAEnum(CalendarEventStatus, name="calendar_event_status"), nullable=False)
    next_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    next_action: Mapped[Optional[str]] = mapped_column(Text)
    date_source: Mapped[Optional[str]] = mapped_column(String(500))
    follow_up: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    clients: Mapped[list[HearingClient]] = relationship(cascade="all, delete-orphan", lazy="selectin")

    @property
    def client_ids(self) -> list[UUID]:
        return [link.client_id for link in self.clients]


class HearingClient(Base):
    __tablename__ = "hearing_clients"
    hearing_id: Mapped[UUID] = mapped_column(ForeignKey("hearing_outcomes.id", ondelete="CASCADE"), primary_key=True)
    client_id: Mapped[UUID] = mapped_column(ForeignKey("clients.id", ondelete="RESTRICT"), primary_key=True)


class Document(Base):
    __tablename__ = "documents"
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    matter_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("matters.id", ondelete="SET NULL"), index=True)
    uploaded_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    name: Mapped[str] = mapped_column(String(300), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(120), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(500), unique=True, nullable=False)
    checksum: Mapped[str] = mapped_column(String(128), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    state: Mapped[DocumentState] = mapped_column(SAEnum(DocumentState, name="document_state"), default=DocumentState.REVIEW, nullable=False)
    extracted_text: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    links: Mapped[Optional[DocumentLinks]] = relationship(cascade="all, delete-orphan", lazy="selectin")


class DocumentLinks(Base):
    __tablename__ = "document_links"
    document_id: Mapped[UUID] = mapped_column(ForeignKey("documents.id", ondelete="CASCADE"), primary_key=True)
    client_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("clients.id", ondelete="RESTRICT"), index=True)
    proceeding_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("proceedings.id", ondelete="RESTRICT"), index=True)
    hearing_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("hearing_outcomes.id", ondelete="RESTRICT"), index=True)
    land_record_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("land_records.id", ondelete="SET NULL"), index=True)


class DiscussionNote(Base):
    __tablename__ = "discussion_notes"
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    matter_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("matters.id", ondelete="SET NULL"), index=True)
    author_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    visibility: Mapped[NoteVisibility] = mapped_column(SAEnum(NoteVisibility, name="note_visibility"), default=NoteVisibility.MANAGING_ADVOCATE, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    case_link: Mapped[Optional[DiscussionCase]] = relationship(cascade="all, delete-orphan", lazy="selectin")

    @property
    def proceeding_id(self) -> Optional[UUID]:
        return self.case_link.proceeding_id if self.case_link else None


class DiscussionCase(Base):
    __tablename__ = "discussion_cases"
    note_id: Mapped[UUID] = mapped_column(ForeignKey("discussion_notes.id", ondelete="CASCADE"), primary_key=True)
    proceeding_id: Mapped[UUID] = mapped_column(ForeignKey("proceedings.id", ondelete="RESTRICT"), nullable=False, index=True)


class LandRecord(Base):
    __tablename__ = "land_records"
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    matter_id: Mapped[UUID] = mapped_column(ForeignKey("matters.id", ondelete="RESTRICT"), nullable=False, index=True)
    proceeding_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("proceedings.id", ondelete="RESTRICT"), index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    status: Mapped[str] = mapped_column(String(40), nullable=False)
    record_type: Mapped[str] = mapped_column(String(120), nullable=False)
    reference: Mapped[str] = mapped_column(String(200), nullable=False)
    village: Mapped[str] = mapped_column(String(200), nullable=False)
    taluka: Mapped[Optional[str]] = mapped_column(String(200))
    district: Mapped[Optional[str]] = mapped_column(String(200))
    source: Mapped[Optional[str]] = mapped_column(String(500))
    notes: Mapped[Optional[str]] = mapped_column(Text)


class BailApplication(Base):
    __tablename__ = "bail_applications"
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    matter_id: Mapped[UUID] = mapped_column(ForeignKey("matters.id", ondelete="RESTRICT"), nullable=False, index=True)
    proceeding_id: Mapped[UUID] = mapped_column(ForeignKey("proceedings.id", ondelete="RESTRICT"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    status: Mapped[str] = mapped_column(String(40), nullable=False)
    application_type: Mapped[str] = mapped_column(String(120), nullable=False)
    reference: Mapped[Optional[str]] = mapped_column(String(200))
    police_station: Mapped[Optional[str]] = mapped_column(String(200))
    custody_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    next_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    notes: Mapped[Optional[str]] = mapped_column(Text)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    actor_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    action: Mapped[str] = mapped_column(String(120), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(80), nullable=False)
    entity_id: Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True))
    metadata_json: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class InvoiceStatus(str, PyEnum):
    DRAFT = "draft"
    ISSUED = "issued"
    PAID = "paid"
    OVERDUE = "overdue"
    CANCELLED = "cancelled"


class InvoiceKind(str, PyEnum):
    QUOTE = "quote"
    INVOICE = "invoice"
    EXPENSE = "expense"
    PAYMENT = "payment"


class Invoice(Base):
    __tablename__ = "invoices"
    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    matter_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("matters.id", ondelete="SET NULL"), index=True)
    client_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("clients.id", ondelete="SET NULL"), index=True)
    invoice_number: Mapped[str] = mapped_column(String(80), nullable=False)
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    kind: Mapped[InvoiceKind] = mapped_column(SAEnum(InvoiceKind, name="invoice_kind"), default=InvoiceKind.INVOICE, nullable=False)
    amount: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[InvoiceStatus] = mapped_column(SAEnum(InvoiceStatus, name="invoice_status"), default=InvoiceStatus.ISSUED, nullable=False)
    due_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    paid_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    notes: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
