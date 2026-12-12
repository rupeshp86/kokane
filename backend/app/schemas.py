from __future__ import annotations

import re
from datetime import datetime
from typing import Any, Generic, Literal, Optional, TypeVar, Union
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_serializer, field_validator, model_validator

from app.models import CalendarEventKind, CalendarEventStatus, ClientStatus, DocumentState, MatterStatus, NoteVisibility, Priority, TaskStatus, UserRole, InvoiceStatus, InvoiceKind
from app.services import as_utc


class APIModel(BaseModel):
    model_config = ConfigDict(from_attributes=True, use_enum_values=True)


class Message(APIModel):
    message: str


class UserRead(APIModel):
    id: UUID
    email: EmailStr
    full_name: str
    role: UserRole
    is_active: bool


class WorkspaceRead(APIModel):
    id: UUID
    name: str
    slug: str


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=160)
    password: str = Field(min_length=12, max_length=128)
    workspace_name: str = Field(default="Kokane Associates", min_length=2, max_length=160)

    @field_validator("full_name", "workspace_name")
    @classmethod
    def no_blank_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("must not be blank")
        return value


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class AuthResponse(APIModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


class ClientOnboardingFields(APIModel):
    intake_stage: Optional[Literal["enquiry", "conflict_check", "consultation", "documents_pending", "engagement_pending", "engaged"]] = None
    conflict_status: Optional[Literal["pending", "cleared", "needs_review"]] = None
    relationship_owner: Optional[UUID] = None
    consultation_at: Optional[datetime] = None
    engagement_scope: Optional[str] = Field(default=None, max_length=10000)

    @field_serializer("consultation_at", when_used="json")
    def serialize_consultation_time(self, value: Optional[datetime]) -> Optional[datetime]:
        return as_utc(value)


class ClientCreate(ClientOnboardingFields):
    name: str = Field(min_length=2, max_length=200)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, max_length=40)
    preferred_language: str = Field(default="English", min_length=1, max_length=40)
    status: ClientStatus = ClientStatus.ACTIVE
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = "Maharashtra"
    pincode: Optional[str] = None
    client_type: Optional[str] = "individual"
    pan_number: Optional[str] = None
    aadhaar_number: Optional[str] = None
    gstin: Optional[str] = None
    emergency_contact: Optional[str] = None
    physical_file_location: Optional[str] = Field(default=None, max_length=120)
    notes: Optional[str] = None

    @field_validator("name", "preferred_language", mode="before")
    @classmethod
    def client_name(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value

    @field_validator("pan_number", mode="before")
    @classmethod
    def validate_pan(cls, v: Optional[str]) -> Optional[str]:
        if not v or not isinstance(v, str) or not v.strip():
            return None
        clean = v.strip().upper()
        if not re.match(r"^[A-Z]{5}[0-9]{4}[A-Z]{1}$", clean):
            raise ValueError("PAN must be in standard 10-character alphanumeric format (e.g. ABCDE1234F)")
        return clean

    @field_validator("aadhaar_number", mode="before")
    @classmethod
    def validate_aadhaar(cls, v: Optional[str]) -> Optional[str]:
        if not v or not isinstance(v, str) or not v.strip():
            return None
        clean = re.sub(r"\D", "", v.strip())
        if len(clean) != 12:
            raise ValueError("Aadhaar number must contain exactly 12 numeric digits")
        return v.strip()

    @field_validator("gstin", mode="before")
    @classmethod
    def validate_gstin(cls, v: Optional[str]) -> Optional[str]:
        if not v or not isinstance(v, str) or not v.strip():
            return None
        clean = v.strip().upper()
        if not re.match(r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$", clean):
            raise ValueError("GSTIN must follow the 15-character statutory format (e.g. 27ABCDE1234F1Z5)")
        return clean

    @field_validator("pincode", mode="before")
    @classmethod
    def validate_pincode(cls, v: Optional[str]) -> Optional[str]:
        if not v or not isinstance(v, str) or not v.strip():
            return None
        clean = v.strip()
        if not re.match(r"^[1-9][0-9]{5}$", clean):
            raise ValueError("Postal PIN code must be a valid 6-digit Indian PIN")
        return clean


class ClientUpdate(ClientOnboardingFields):
    name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, max_length=40)
    preferred_language: Optional[str] = Field(default=None, max_length=40)
    status: Optional[ClientStatus] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    client_type: Optional[str] = None
    pan_number: Optional[str] = None
    aadhaar_number: Optional[str] = None
    gstin: Optional[str] = None
    emergency_contact: Optional[str] = None
    physical_file_location: Optional[str] = Field(default=None, max_length=120)
    notes: Optional[str] = None

    @model_validator(mode="after")
    def required_client_fields(self):
        for field in ("name", "preferred_language", "status"):
            value = getattr(self, field)
            if field in self.model_fields_set and (value is None or len(value.strip()) < (2 if field == "name" else 1)):
                raise ValueError(f"{field} cannot be empty")
        if self.name is not None:
            self.name = self.name.strip()
        if self.preferred_language is not None:
            self.preferred_language = self.preferred_language.strip()
        if self.pan_number:
            clean_pan = self.pan_number.strip().upper()
            if not re.match(r"^[A-Z]{5}[0-9]{4}[A-Z]{1}$", clean_pan):
                raise ValueError("PAN must be in standard 10-character alphanumeric format (e.g. ABCDE1234F)")
            self.pan_number = clean_pan
        if self.aadhaar_number:
            clean_aadhaar = re.sub(r"\D", "", self.aadhaar_number.strip())
            if len(clean_aadhaar) != 12:
                raise ValueError("Aadhaar number must contain exactly 12 numeric digits")
            self.aadhaar_number = self.aadhaar_number.strip()
        if self.pincode:
            clean_pin = self.pincode.strip()
            if not re.match(r"^[1-9][0-9]{5}$", clean_pin):
                raise ValueError("Postal PIN code must be a valid 6-digit Indian PIN")
            self.pincode = clean_pin
        if self.gstin:
            clean_gst = self.gstin.strip().upper()
            if not re.match(r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$", clean_gst):
                raise ValueError("GSTIN must follow the 15-character statutory format (e.g. 27ABCDE1234F1Z5)")
            self.gstin = clean_gst
        return self


class ClientRead(APIModel):
    id: UUID
    workspace_id: UUID
    name: str
    email: Optional[EmailStr]
    phone: Optional[str]
    preferred_language: str
    status: ClientStatus
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    client_type: Optional[str] = None
    pan_number: Optional[str] = None
    aadhaar_number: Optional[str] = None
    gstin: Optional[str] = None
    emergency_contact: Optional[str] = None
    physical_file_location: Optional[str] = Field(default=None, max_length=120)
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    onboarding: Optional[ClientOnboardingFields] = None


class MatterCreate(BaseModel):
    client_id: UUID
    title: str = Field(min_length=3, max_length=240)
    practice_area: str = Field(min_length=2, max_length=120)
    status: MatterStatus = MatterStatus.ACTIVE
    priority: Priority = Priority.NORMAL
    restricted: bool = False
    lead_advocate_id: Optional[UUID] = None
    next_action: Optional[str] = Field(default=None, max_length=300)
    next_date: Optional[datetime] = None
    case_type: Optional[str] = Field(default=None, max_length=100)
    current_stage: Optional[str] = Field(default=None, max_length=100)
    court_forum: Optional[str] = Field(default=None, max_length=200)
    opponent_name: Optional[str] = Field(default=None, max_length=200)
    case_number: Optional[str] = Field(default=None, max_length=120)
    case_details: Optional[str] = None

    @field_validator("title", "practice_area", mode="before")
    @classmethod
    def matter_text(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value

    @field_validator("status", mode="before")
    @classmethod
    def normalize_status(cls, value: Any) -> Any:
        if isinstance(value, str):
            v = value.strip().lower().replace(" ", "_").replace("-", "_")
            if v in ("pick_later", "picklater", "deferred"):
                return MatterStatus.DEPRIORITISED
            if v in ("disposed", "finished", "decreed", "done"):
                return MatterStatus.COMPLETED
            if v in ("stayed", "on_stay"):
                return MatterStatus.BLOCKED
            if v in ("in_progress", "running", "live"):
                return MatterStatus.ACTIVE
            if v in ("waiting", "listed"):
                return MatterStatus.PENDING
            try:
                return MatterStatus(v)
            except ValueError:
                for member in MatterStatus:
                    if member.value.lower() == v or member.name.lower() == v:
                        return member
        return value


class MatterUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=240)
    practice_area: Optional[str] = Field(default=None, min_length=2, max_length=120)
    status: Optional[MatterStatus] = None
    priority: Optional[Priority] = None
    restricted: Optional[bool] = None
    lead_advocate_id: Optional[UUID] = None
    next_action: Optional[str] = Field(default=None, max_length=300)
    next_date: Optional[datetime] = None
    case_type: Optional[str] = Field(default=None, max_length=100)
    current_stage: Optional[str] = Field(default=None, max_length=100)
    court_forum: Optional[str] = Field(default=None, max_length=200)
    opponent_name: Optional[str] = Field(default=None, max_length=200)
    case_number: Optional[str] = Field(default=None, max_length=120)
    case_details: Optional[str] = None

    @field_validator("title", "practice_area", mode="before")
    @classmethod
    def strip_text(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("status", mode="before")
    @classmethod
    def normalize_update_status(cls, value: Any) -> Any:
        if isinstance(value, str):
            v = value.strip().lower().replace(" ", "_").replace("-", "_")
            if v in ("pick_later", "picklater", "deferred"):
                return MatterStatus.DEPRIORITISED
            if v in ("disposed", "finished", "decreed", "done"):
                return MatterStatus.COMPLETED
            if v in ("stayed", "on_stay"):
                return MatterStatus.BLOCKED
            if v in ("in_progress", "running", "live"):
                return MatterStatus.ACTIVE
            if v in ("waiting", "listed"):
                return MatterStatus.PENDING
            try:
                return MatterStatus(v)
            except ValueError:
                for member in MatterStatus:
                    if member.value.lower() == v or member.name.lower() == v:
                        return member
        return value

    @model_validator(mode="after")
    def required_matter_fields(self):
        for field in ("title", "practice_area", "status", "priority", "restricted"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be empty")
        return self


class MatterRead(APIModel):
    id: UUID
    workspace_id: UUID
    client_id: UUID
    lead_advocate_id: Optional[UUID]
    title: str
    practice_area: str
    status: MatterStatus
    priority: Priority
    restricted: bool
    next_action: Optional[str]
    next_date: Optional[datetime]
    case_type: Optional[str] = None
    current_stage: Optional[str] = None
    court_forum: Optional[str] = None
    opponent_name: Optional[str] = None
    case_number: Optional[str] = None
    case_details: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    @field_serializer("next_date", when_used="json")
    def serialize_next_date(self, value: Optional[datetime]) -> Optional[datetime]:
        return as_utc(value)


VenueType = Literal["court", "police_station", "tehsil_office", "talathi_office", "tribunal", "sub_registrar", "other_office"]


class VenueUpdate(APIModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    venue_type: Optional[VenueType] = None
    location: Optional[str] = Field(default=None, min_length=1, max_length=500)
    district: Optional[str] = Field(default=None, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=40)
    map_url: Optional[str] = Field(default=None, max_length=2048)
    status: Optional[Literal["active", "archived"]] = None

    @field_validator("title", "location", mode="before")
    @classmethod
    def trim_required_text(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("map_url")
    @classmethod
    def require_http_link(cls, value):
        if value and not value.lower().startswith(("https://", "http://")):
            raise ValueError("Enter an HTTP or HTTPS map link.")
        return value

    @model_validator(mode="after")
    def required_fields(self):
        for field in ("title", "venue_type", "location", "status"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be empty")
        return self


class VenueCreate(VenueUpdate):
    title: str = Field(min_length=3, max_length=200)
    venue_type: VenueType
    location: str = Field(min_length=1, max_length=500)
    status: Literal["active", "archived"] = "active"


class VenueRead(VenueCreate):
    id: UUID
    workspace_id: UUID


class ProceedingDetailsFields(APIModel):
    venue_id: Optional[UUID] = None
    short_name: Optional[str] = Field(default=None, max_length=200)


class ProceedingCreate(ProceedingDetailsFields):
    matter_id: UUID
    title: str = Field(min_length=3, max_length=240)
    reference: Optional[str] = Field(default=None, max_length=120)
    forum: Optional[str] = Field(default=None, max_length=220)
    location: Optional[str] = Field(default=None, max_length=200)
    status: str = Field(default="active", max_length=80)
    next_date: Optional[datetime] = None
    additional_client_ids: list[UUID] = Field(default_factory=list, max_length=100)


class ProceedingUpdate(ProceedingDetailsFields):
    matter_id: Optional[UUID] = None
    title: Optional[str] = Field(default=None, min_length=3, max_length=240)
    reference: Optional[str] = Field(default=None, max_length=120)
    forum: Optional[str] = Field(default=None, max_length=220)
    location: Optional[str] = Field(default=None, max_length=200)
    status: Optional[str] = Field(default=None, max_length=80)
    next_date: Optional[datetime] = None
    additional_client_ids: list[UUID] = Field(default_factory=list, max_length=100)

    @model_validator(mode="after")
    def required_fields(self):
        for field in ("matter_id", "title", "status"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be empty")
        return self


class ProceedingRead(APIModel):
    id: UUID
    workspace_id: UUID
    matter_id: UUID
    title: str
    reference: Optional[str]
    forum: str
    location: Optional[str]
    status: str
    next_date: Optional[datetime]
    created_at: datetime
    details: Optional[ProceedingDetailsFields] = None
    additional_client_ids: list[UUID] = Field(default_factory=list)

    @field_serializer("next_date", when_used="json")
    def serialize_next_date(self, value: Optional[datetime]) -> Optional[datetime]:
        return as_utc(value)


class TaskLinks(BaseModel):
    proceeding_id: Optional[UUID] = None
    parent_task_id: Optional[UUID] = None
    event_id: Optional[UUID] = None
    blocker_reason: Optional[str] = Field(default=None, max_length=10000)


class TaskCreate(TaskLinks):
    matter_id: Optional[UUID] = None
    owner_id: Optional[UUID] = None
    title: str = Field(min_length=1, max_length=300)
    description: Optional[str] = None
    status: TaskStatus = TaskStatus.PLANNED
    priority: Priority = Priority.NORMAL
    due_at: Optional[datetime] = None
    depends_on: list[UUID] = Field(default_factory=list, max_length=200)
    reminder_at: Optional[datetime] = None

    @field_validator("title")
    @classmethod
    def task_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("task title must not be blank")
        return value


class TaskUpdate(TaskLinks):
    matter_id: Optional[UUID] = None
    owner_id: Optional[UUID] = None
    title: Optional[str] = Field(default=None, min_length=1, max_length=300)
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    priority: Optional[Priority] = None
    due_at: Optional[datetime] = None
    reminder_at: Optional[datetime] = None
    depends_on: list[UUID] = Field(default_factory=list, max_length=200)

    @model_validator(mode="after")
    def require_values(self):
        for key in ("title", "status", "priority"):
            if key in self.model_fields_set and getattr(self, key) is None:
                raise ValueError(f"{key} cannot be empty")
        return self


class DependencyCreate(BaseModel):
    depends_on_id: UUID


class FollowUpCreate(BaseModel):
    title: str = Field(min_length=3, max_length=300)
    owner_id: Optional[UUID] = None
    due_at: Optional[datetime] = None
    priority: Priority = Priority.NORMAL


class ReminderCreate(BaseModel):
    remind_at: datetime
    channel: str = Field(default="in_app", pattern="^(in_app|email)$")


class TaskRead(APIModel):
    id: UUID
    workspace_id: UUID
    matter_id: Optional[UUID]
    owner_id: Optional[UUID]
    title: str
    description: Optional[str]
    status: TaskStatus
    priority: Priority
    due_at: Optional[datetime]
    completed_at: Optional[datetime]
    depends_on: list[UUID] = Field(default_factory=list)
    reminder_at: Optional[datetime] = None
    proceeding_id: Optional[UUID] = None
    parent_task_id: Optional[UUID] = None
    event_id: Optional[UUID] = None
    hearing_id: Optional[UUID] = None
    blocker_reason: Optional[str] = None
    client_ids: list[UUID] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime

    @field_serializer("due_at", "completed_at", "reminder_at", "created_at", "updated_at", when_used="json")
    def utc(self, value):
        return as_utc(value)


class PreparationCheck(BaseModel):
    id: UUID
    title: str = Field(min_length=1, max_length=300)
    done: bool = False


class CalendarDetails(BaseModel):
    venue_id: Optional[UUID] = None
    room: Optional[str] = Field(default=None, max_length=200)
    agenda: Optional[str] = Field(default=None, max_length=10000)
    checklist: list[PreparationCheck] = Field(default_factory=list, max_length=200)
    required_document_ids: list[UUID] = Field(default_factory=list, max_length=200)


class CalendarEventCreate(CalendarDetails):
    matter_id: Optional[UUID] = None
    proceeding_id: Optional[UUID] = None
    owner_id: Optional[UUID] = None
    title: str = Field(min_length=3, max_length=240)
    detail: Optional[str] = Field(default=None, max_length=500)
    kind: CalendarEventKind
    status: CalendarEventStatus = CalendarEventStatus.CONFIRMED
    starts_at: datetime
    ends_at: datetime
    reminder_minutes: Optional[int] = Field(default=60, ge=0, le=10080)

    @model_validator(mode="after")
    def valid_range(self) -> "CalendarEventCreate":
        if as_utc(self.ends_at) <= as_utc(self.starts_at):
            raise ValueError("ends_at must be after starts_at")
        return self


class CalendarEventUpdate(CalendarDetails):
    matter_id: Optional[UUID] = None
    proceeding_id: Optional[UUID] = None
    owner_id: Optional[UUID] = None
    title: Optional[str] = Field(default=None, min_length=3, max_length=240)
    detail: Optional[str] = Field(default=None, max_length=500)
    kind: Optional[CalendarEventKind] = None
    status: Optional[CalendarEventStatus] = None
    starts_at: Optional[datetime] = None
    ends_at: Optional[datetime] = None
    reminder_minutes: Optional[int] = Field(default=None, ge=0, le=10080)

    @model_validator(mode="after")
    def require_values(self):
        for key in ("title", "kind", "status", "starts_at", "ends_at"):
            if key in self.model_fields_set and getattr(self, key) is None:
                raise ValueError(f"{key} cannot be empty")
        return self


class CalendarEventRead(APIModel):
    id: UUID
    workspace_id: UUID
    matter_id: Optional[UUID]
    proceeding_id: Optional[UUID]
    owner_id: Optional[UUID]
    title: str
    detail: Optional[str]
    kind: CalendarEventKind
    status: CalendarEventStatus
    starts_at: datetime
    ends_at: datetime
    reminder_minutes: Optional[int]
    created_at: datetime
    updated_at: datetime
    venue_id: Optional[UUID] = None
    room: Optional[str] = None
    agenda: Optional[str] = None
    hearing_id: Optional[UUID] = None
    checklist: list[PreparationCheck] = Field(default_factory=list)
    required_document_ids: list[UUID] = Field(default_factory=list)
    client_ids: list[UUID] = Field(default_factory=list)

    @field_serializer("starts_at", "ends_at", "created_at", "updated_at", when_used="json")
    def utc(self, value):
        return as_utc(value)


class HearingUpdate(BaseModel):
    proceeding_id: Optional[UUID] = None
    event_id: Optional[UUID] = None
    client_ids: list[UUID] = Field(default_factory=list, max_length=100)
    held_at: Optional[datetime] = None
    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    result: Optional[str] = Field(default=None, max_length=40)
    summary: Optional[str] = Field(default=None, min_length=1, max_length=20000)
    directions: Optional[str] = Field(default=None, max_length=20000)
    status: Optional[CalendarEventStatus] = None
    next_date: Optional[datetime] = None
    next_action: Optional[str] = Field(default=None, max_length=10000)
    date_source: Optional[str] = Field(default=None, max_length=500)
    follow_up: Optional[bool] = None

    @model_validator(mode="after")
    def require_values(self):
        for key in ("proceeding_id", "held_at", "title", "summary", "status", "follow_up"):
            if key in self.model_fields_set and getattr(self, key) is None:
                raise ValueError(f"{key} cannot be empty")
        return self


class HearingCreate(HearingUpdate):
    request_id: UUID
    proceeding_id: UUID
    held_at: datetime
    title: str = Field(min_length=3, max_length=200)
    summary: str = Field(min_length=1, max_length=20000)
    status: CalendarEventStatus = CalendarEventStatus.AWAITED
    follow_up: bool = False


class HearingRead(HearingCreate, APIModel):
    id: UUID
    workspace_id: UUID
    matter_id: UUID
    created_at: datetime

    @field_serializer("held_at", "next_date", "created_at", when_used="json")
    def utc(self, value):
        return as_utc(value)


class HearingSave(APIModel):
    entry: HearingRead
    proceeding: ProceedingRead
    event: Optional[CalendarEventRead] = None
    task: Optional[TaskRead] = None
    removed_event_id: Optional[UUID] = None


class DiscussionCreate(BaseModel):
    matter_id: Optional[UUID] = None
    proceeding_id: Optional[UUID] = None
    title: str = Field(min_length=3, max_length=300)
    body: str = Field(min_length=1)
    visibility: NoteVisibility = NoteVisibility.MANAGING_ADVOCATE


class DiscussionUpdate(BaseModel):
    matter_id: Optional[UUID] = None
    proceeding_id: Optional[UUID] = None
    title: Optional[str] = Field(default=None, min_length=3, max_length=300)
    body: Optional[str] = Field(default=None, min_length=1)
    visibility: Optional[NoteVisibility] = None


class DiscussionRead(APIModel):
    id: UUID
    workspace_id: UUID
    matter_id: Optional[UUID]
    author_id: UUID
    proceeding_id: Optional[UUID] = None
    title: str
    body: str
    visibility: NoteVisibility
    created_at: datetime
    updated_at: datetime


class DocumentRead(APIModel):
    id: UUID
    workspace_id: UUID
    matter_id: Optional[UUID]
    uploaded_by_id: UUID
    client_id: Optional[UUID] = None
    proceeding_id: Optional[UUID] = None
    hearing_id: Optional[UUID] = None
    land_record_id: Optional[UUID] = None
    name: str
    mime_type: str
    checksum: str
    size_bytes: int
    version: int
    state: DocumentState
    created_at: datetime


class DocumentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=300)
    state: Optional[DocumentState] = None
    matter_id: Optional[UUID] = None
    client_id: Optional[UUID] = None
    proceeding_id: Optional[UUID] = None


class RegisterFields(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    matter_id: Optional[UUID] = None
    proceeding_id: Optional[UUID] = None
    notes: Optional[str] = Field(default=None, max_length=20000)


class LandFields(RegisterFields):
    status: Optional[Literal["draft", "under_review", "verified", "archived", "Title review", "Mutation linked", "Evidence collected", "Search cleared"]] = None
    record_type: Optional[str] = Field(default=None, max_length=120)
    reference: Optional[str] = Field(default=None, max_length=120)
    village: Optional[str] = Field(default=None, max_length=200)
    taluka: Optional[str] = Field(default=None, max_length=200)
    district: Optional[str] = Field(default=None, max_length=200)
    source: Optional[str] = Field(default=None, max_length=500)


class BailFields(RegisterFields):
    status: Optional[Literal["preparation", "filed", "hearing", "granted", "rejected", "closed"]] = None
    application_type: Optional[str] = Field(default=None, max_length=120)
    reference: Optional[str] = Field(default=None, max_length=200)
    police_station: Optional[str] = Field(default=None, max_length=200)
    custody_at: Optional[datetime] = None
    next_date: Optional[datetime] = None

    @field_serializer("custody_at", "next_date", when_used="json")
    def utc(self, value):
        return as_utc(value)


class LandRead(LandFields, APIModel):
    id: UUID
    workspace_id: UUID


class BailRead(BailFields, APIModel):
    id: UUID
    workspace_id: UUID


class DocumentViewer(APIModel):
    document: DocumentRead
    content_url: str
    can_preview: bool
    text_preview: Optional[str] = None


T = TypeVar("T")


class Page(APIModel, Generic[T]):
    items: list[T]
    total: int
    limit: int
    offset: int


class InvoiceCreate(BaseModel):
    matter_id: Optional[UUID] = None
    client_id: Optional[UUID] = None
    invoice_number: str = Field(min_length=1, max_length=80)
    title: str = Field(min_length=1, max_length=300)
    kind: InvoiceKind = InvoiceKind.INVOICE
    amount: int = Field(ge=0, le=2147483647)
    status: InvoiceStatus = InvoiceStatus.ISSUED
    due_date: Optional[datetime] = None
    paid_at: Optional[datetime] = None
    notes: Optional[str] = None

    @field_validator("title", mode="before")
    @classmethod
    def strip_invoice_title(cls, v: str) -> str:
        if isinstance(v, str):
            v = v.strip()
            if not v:
                raise ValueError("Invoice title cannot be empty")
        return v


class InvoiceUpdate(BaseModel):
    matter_id: Optional[UUID] = None
    client_id: Optional[UUID] = None
    invoice_number: Optional[str] = Field(default=None, min_length=1, max_length=80)
    title: Optional[str] = Field(default=None, min_length=1, max_length=300)
    kind: Optional[InvoiceKind] = None
    amount: Optional[int] = Field(default=None, ge=0, le=2147483647)
    status: Optional[InvoiceStatus] = None
    due_date: Optional[datetime] = None
    paid_at: Optional[datetime] = None
    notes: Optional[str] = None

    @field_validator("title", mode="before")
    @classmethod
    def strip_invoice_title(cls, v: str) -> str:
        if isinstance(v, str):
            v = v.strip()
            if not v:
                raise ValueError("Invoice title cannot be empty")
        return v


class InvoiceRead(APIModel):
    id: UUID
    workspace_id: UUID
    matter_id: Optional[UUID]
    client_id: Optional[UUID]
    invoice_number: str
    title: str
    kind: InvoiceKind
    amount: int
    status: InvoiceStatus
    due_date: Optional[datetime]
    paid_at: Optional[datetime]
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    @field_serializer("due_date", "paid_at", when_used="json")
    def utc(self, value):
        return as_utc(value)


class AuditLogCreate(APIModel):
    action: str = Field(min_length=1, max_length=120)
    entity_type: str = Field(min_length=1, max_length=80)
    entity_id: Optional[Union[UUID, str]] = None
    metadata_json: dict[str, Any] = Field(default_factory=dict)


class AuditLogRead(APIModel):
    id: UUID
    workspace_id: UUID
    actor_id: UUID
    actor_name: Optional[str] = None
    actor_email: Optional[str] = None
    actor_role: Optional[str] = None
    action: str
    entity_type: str
    entity_id: Optional[UUID] = None
    metadata_json: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime

    @field_serializer("created_at", when_used="json")
    def utc_created(self, value):
        return as_utc(value)
