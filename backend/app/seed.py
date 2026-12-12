from __future__ import annotations

import argparse
from getpass import getpass
from datetime import datetime, timedelta, timezone
from pathlib import Path
import hashlib
from uuid import uuid4

from sqlalchemy import select

from app.core.config import get_settings
from app.core.security import hash_password
from app.db import Base, SessionLocal, engine
from app.models import (
    BailApplication,
    CalendarEvent, CalendarEventKind, CalendarEventStatus,
    Client, ClientStatus,
    DiscussionNote, NoteVisibility,
    Document, DocumentState,
    Invoice, InvoiceKind, InvoiceStatus,
    LandRecord,
    Matter, MatterStatus,
    Priority, Proceeding,
    Task, TaskDependency, TaskStatus,
    User, UserRole, Venue, Workspace, WorkspaceMembership,
)
from app.services import storage_path


def create_valid_pdf_bytes(title: str, text_content: str) -> bytes:
    raw_lines = [l.strip() for l in text_content.replace("\r", "").split("\n") if l.strip()]
    lines = []
    for l in raw_lines:
        while len(l) > 75:
            split_at = l[:75].rfind(" ")
            if split_at == -1:
                split_at = 75
            lines.append(l[:split_at])
            l = l[split_at:].strip()
        if l:
            lines.append(l)

    stream_content = f"BT /F1 15 Tf 50 770 Td ({title}) Tj ET\n"
    stream_content += "BT /F1 10 Tf 50 750 Td (Kokane Associates - Advocates & Legal Consultants, Pune) Tj ET\n"
    stream_content += "0.5 w 50 740 m 545 740 l S\n"
    y = 710
    for line in lines:
        safe_line = line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        stream_content += f"BT /F1 11 Tf 50 {y} Td ({safe_line}) Tj ET\n"
        y -= 18

    stream_bytes = stream_content.encode("latin1", errors="replace")
    stream_len = len(stream_bytes)

    pdf = bytearray()
    pdf.extend(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offsets = []

    offsets.append(len(pdf))
    pdf.extend(b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n")

    offsets.append(len(pdf))
    pdf.extend(b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n")

    offsets.append(len(pdf))
    pdf.extend(b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n")

    offsets.append(len(pdf))
    pdf.extend(f"4 0 obj\n<< /Length {stream_len} >>\nstream\n".encode("latin1"))
    pdf.extend(stream_bytes)
    pdf.extend(b"\nendstream\nendobj\n")

    offsets.append(len(pdf))
    pdf.extend(b"5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n")

    xref_offset = len(pdf)
    pdf.extend(b"xref\n0 6\n0000000000 65535 f \n")
    for off in offsets:
        pdf.extend(f"{off:010d} 00000 n \n".encode("latin1"))

    pdf.extend(f"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n".encode("latin1"))
    return bytes(pdf)


def seed(email: str, password: str, name: str) -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == email.lower()))
        workspace = db.scalar(select(Workspace).where(Workspace.slug == "kokane-associates"))

        if not workspace:
            workspace = Workspace(name="Kokane Associates", slug="kokane-associates")
            db.add(workspace)
            db.flush()

        if not user:
            user = User(
                email=email.lower(),
                full_name=name,
                password_hash=hash_password(password),
                role=UserRole.MANAGING_ADVOCATE,
                is_active=True,
            )
            db.add(user)
            db.flush()
            db.add(WorkspaceMembership(workspace_id=workspace.id, user_id=user.id, role=UserRole.MANAGING_ADVOCATE))
            db.flush()

        # Seed Team Members
        ajoshi = db.scalar(select(User).where(User.email == "a.joshi@example.com"))
        if not ajoshi:
            ajoshi = User(
                email="a.joshi@example.com",
                full_name="Aniket Joshi",
                password_hash=hash_password("Pass123!"),
                role=UserRole.ASSOCIATE,
                is_active=True,
            )
            db.add(ajoshi)
            db.flush()
            db.add(WorkspaceMembership(workspace_id=workspace.id, user_id=ajoshi.id, role=UserRole.ASSOCIATE))

        smore = db.scalar(select(User).where(User.email == "s.more@example.com"))
        if not smore:
            smore = User(
                email="s.more@example.com",
                full_name="Sanjay More",
                password_hash=hash_password("Pass123!"),
                role=UserRole.PARALEGAL,
                is_active=True,
            )
            db.add(smore)
            db.flush()
            db.add(WorkspaceMembership(workspace_id=workspace.id, user_id=smore.id, role=UserRole.PARALEGAL))

        now = datetime.now(timezone.utc)

        # 1. Seed Clients
        client_specs = [
            {"name": "Rohan Deshmukh", "email": "rohan.deshmukh@example.com", "phone": "+91 98220 11223", "preferred_language": "English", "status": ClientStatus.ACTIVE, "physical_file_location": "Chamber Red Compactor · Rack A-04 · Shelf 2 · Bundle #108"},
            {"name": "Meera Kulkarni", "email": "meera.kulkarni@example.com", "phone": "+91 98221 44556", "preferred_language": "Marathi", "status": ClientStatus.ACTIVE, "physical_file_location": "Chamber Rack B-12 · Tier 3 · Box File #45"},
            {"name": "Nikhil Deshpande", "email": "nikhil.deshpande@example.com", "phone": "+91 98222 77889", "preferred_language": "Marathi", "status": ClientStatus.ACTIVE, "physical_file_location": "Revenue Archive · Rack C-07 · Shelf 1 · File #89"},
            {"name": "Anaya Shinde", "email": "anaya.shinde@example.com", "phone": "+91 98223 99001", "preferred_language": "English", "status": ClientStatus.ACTIVE, "physical_file_location": "Property Cell · Rack D-02 · Compactor Shelf 4 · File #204"},
        ]
        clients_map: dict[str, Client] = {}
        for spec in client_specs:
            c = db.scalar(select(Client).where(Client.workspace_id == workspace.id, Client.name == spec["name"]))
            if not c:
                c = Client(workspace_id=workspace.id, **spec)
                db.add(c)
                db.flush()
            clients_map[c.name] = c

        # 2. Seed Matters
        matter_specs = [
            {"title": "State v. Rohan Deshmukh", "client_id": clients_map["Rohan Deshmukh"].id, "practice_area": "Criminal / Bail", "status": MatterStatus.ACTIVE, "priority": Priority.CRITICAL, "restricted": True, "next_action": "Record today's hearing and review directions", "next_date": now + timedelta(hours=2)},
            {"title": "Kulkarni v. Patil", "client_id": clients_map["Meera Kulkarni"].id, "practice_area": "Civil litigation", "status": MatterStatus.ACTIVE, "priority": Priority.HIGH, "restricted": False, "next_action": "Reply review with senior advocate", "next_date": now + timedelta(days=1)},
            {"title": "Deshpande family mutation", "client_id": clients_map["Nikhil Deshpande"].id, "practice_area": "Revenue / Land", "status": MatterStatus.ACTIVE, "priority": Priority.NORMAL, "restricted": False, "next_action": "Notice issued · inspection scheduled", "next_date": now + timedelta(days=6)},
            {"title": "Shinde property due diligence", "client_id": clients_map["Anaya Shinde"].id, "practice_area": "Property documentation", "status": MatterStatus.ACTIVE, "priority": Priority.NORMAL, "restricted": False, "next_action": "Title search and 30-year index verification", "next_date": now + timedelta(days=8)},
        ]
        matters_map: dict[str, Matter] = {}
        for spec in matter_specs:
            m = db.scalar(select(Matter).where(Matter.workspace_id == workspace.id, Matter.title == spec["title"]))
            if not m:
                m = Matter(workspace_id=workspace.id, lead_advocate_id=user.id, **spec)
                db.add(m)
                db.flush()
            matters_map[m.title] = m

        # 3. Seed Proceedings
        proc_specs = [
            {"matter_id": matters_map["State v. Rohan Deshmukh"].id, "title": "Regular bail application", "forum": "Pune District & Sessions Court", "reference": "DEMO-CR-26-041", "location": "Court Hall 4 · Item 18", "status": "Hearing today", "next_date": now + timedelta(hours=2)},
            {"matter_id": matters_map["Kulkarni v. Patil"].id, "title": "Civil partition suit", "forum": "Civil Judge Senior Division, Pune", "reference": "DEMO-CS-22-118", "location": "Court Hall 2 · Item 7", "status": "Reply review", "next_date": now + timedelta(days=1)},
            {"matter_id": matters_map["Deshpande family mutation"].id, "title": "Revenue mutation objection", "forum": "Tahsildar Office, Haveli", "reference": "DEMO-MUT-26-009", "location": "Revenue counter · Inquiry", "status": "Notice issued", "next_date": now + timedelta(days=6)},
        ]
        proceedings_map: dict[str, Proceeding] = {}
        for spec in proc_specs:
            p = db.scalar(select(Proceeding).where(Proceeding.workspace_id == workspace.id, Proceeding.reference == spec["reference"]))
            if not p:
                p = Proceeding(workspace_id=workspace.id, **spec)
                db.add(p)
                db.flush()
            proceedings_map[p.reference or p.title] = p

        # 4. Seed Tasks
        task_specs = [
            {"title": "Review remand papers and finalise bail brief", "matter_id": matters_map["State v. Rohan Deshmukh"].id, "owner_id": user.id, "priority": Priority.CRITICAL, "status": TaskStatus.IN_PROGRESS, "due_at": now + timedelta(hours=1)},
            {"title": "Prepare written response to prosecution objection", "matter_id": matters_map["State v. Rohan Deshmukh"].id, "owner_id": ajoshi.id, "priority": Priority.HIGH, "status": TaskStatus.PLANNED, "due_at": now + timedelta(days=4)},
            {"title": "Confirm next date after senior review", "matter_id": matters_map["State v. Rohan Deshmukh"].id, "owner_id": user.id, "priority": Priority.NORMAL, "status": TaskStatus.BLOCKED, "due_at": now + timedelta(days=5)},
            {"title": "Approve reply to mutation objection", "matter_id": matters_map["Deshpande family mutation"].id, "owner_id": ajoshi.id, "priority": Priority.HIGH, "status": TaskStatus.REVIEW, "due_at": now + timedelta(hours=5)},
            {"title": "Request certified copy of order", "matter_id": matters_map["Kulkarni v. Patil"].id, "owner_id": smore.id, "priority": Priority.NORMAL, "status": TaskStatus.BLOCKED, "due_at": now + timedelta(days=1)},
            {"title": "Prepare title chain checklist", "matter_id": matters_map["Shinde property due diligence"].id, "owner_id": ajoshi.id, "priority": Priority.NORMAL, "status": TaskStatus.PLANNED, "due_at": now + timedelta(days=3)},
        ]
        tasks_map: dict[str, Task] = {}
        for spec in task_specs:
            t = db.scalar(select(Task).where(Task.workspace_id == workspace.id, Task.title == spec["title"]))
            if not t:
                t = Task(workspace_id=workspace.id, **spec)
                db.add(t)
                db.flush()
            tasks_map[t.title] = t

        # Connect dependencies
        t1 = tasks_map.get("Review remand papers and finalise bail brief")
        t2 = tasks_map.get("Prepare written response to prosecution objection")
        t3 = tasks_map.get("Confirm next date after senior review")
        if t1 and t2:
            if not db.scalar(select(TaskDependency).where(TaskDependency.task_id == t2.id, TaskDependency.depends_on_id == t1.id)):
                db.add(TaskDependency(task_id=t2.id, depends_on_id=t1.id))
        if t2 and t3:
            if not db.scalar(select(TaskDependency).where(TaskDependency.task_id == t3.id, TaskDependency.depends_on_id == t2.id)):
                db.add(TaskDependency(task_id=t3.id, depends_on_id=t2.id))

        # 5. Seed Calendar Events
        cal_specs = [
            {"title": "Bail hearing - State v. Rohan Deshmukh", "matter_id": matters_map["State v. Rohan Deshmukh"].id, "proceeding_id": proceedings_map["DEMO-CR-26-041"].id, "kind": CalendarEventKind.HEARING, "status": CalendarEventStatus.CONFIRMED, "starts_at": now + timedelta(hours=1), "ends_at": now + timedelta(hours=2), "detail": "Court Hall 4 · Item 18 · Arguments on regular bail"},
            {"title": "Hearing - Kulkarni v. Patil", "matter_id": matters_map["Kulkarni v. Patil"].id, "proceeding_id": proceedings_map["DEMO-CS-22-118"].id, "kind": CalendarEventKind.HEARING, "status": CalendarEventStatus.CONFIRMED, "starts_at": now + timedelta(hours=3), "ends_at": now + timedelta(hours=4), "detail": "Court Hall 2 · Reply review by Senior Division Judge"},
            {"title": "Revenue Inquiry - Mutation Entry 24/2026", "matter_id": matters_map["Deshpande family mutation"].id, "proceeding_id": proceedings_map["DEMO-MUT-26-009"].id, "kind": CalendarEventKind.HEARING, "status": CalendarEventStatus.AWAITED, "starts_at": now + timedelta(hours=6), "ends_at": now + timedelta(hours=7), "detail": "Haveli Tahsildar counter · Inquiry on Gat 214 objection"},
            {"title": "Office visit - Sub-Registrar, Haveli", "matter_id": matters_map["Deshpande family mutation"].id, "kind": CalendarEventKind.OFFICE_VISIT, "status": CalendarEventStatus.CONFIRMED, "starts_at": now + timedelta(days=2, hours=3), "ends_at": now + timedelta(days=2, hours=4), "detail": "Verification of registered index-II records"},
            {"title": "Drafting focus block - Title search note", "matter_id": matters_map["Shinde property due diligence"].id, "kind": CalendarEventKind.FOCUS_BLOCK, "status": CalendarEventStatus.CONFIRMED, "starts_at": now + timedelta(days=1, hours=2), "ends_at": now + timedelta(days=1, hours=4), "detail": "Deep dive into 30-year search report extracts"},
            # Specific late November 2026 calendar schedule
            {"title": "Bail Application Hearing · Arguments on Say & Parity", "matter_id": matters_map["State v. Rohan Deshmukh"].id, "proceeding_id": proceedings_map["DEMO-CR-26-041"].id, "kind": CalendarEventKind.HEARING, "status": CalendarEventStatus.CONFIRMED, "starts_at": datetime(2026, 11, 23, 10, 30, tzinfo=timezone.utc), "ends_at": datetime(2026, 11, 23, 11, 45, tzinfo=timezone.utc), "detail": "Court Hall 7 · Sessions Court Pune · Item 14 · Regular bail argument on Say & Parity"},
            {"title": "Client Strategy Conference · Injunction Say Review", "matter_id": matters_map["Kulkarni v. Patil"].id, "proceeding_id": proceedings_map["DEMO-CS-22-118"].id, "kind": CalendarEventKind.OFFICE_VISIT, "status": CalendarEventStatus.CONFIRMED, "starts_at": datetime(2026, 11, 23, 14, 0, tzinfo=timezone.utc), "ends_at": datetime(2026, 11, 23, 15, 30, tzinfo=timezone.utc), "detail": "Chamber No. 14 · Meera Kulkarni · Review Exhibit 5 status quo say & evidence affidavit"},
            {"title": "Drafting Focus Block · Written Say to Prosecution Objection", "matter_id": matters_map["State v. Rohan Deshmukh"].id, "kind": CalendarEventKind.FOCUS_BLOCK, "status": CalendarEventStatus.CONFIRMED, "starts_at": datetime(2026, 11, 23, 16, 30, tzinfo=timezone.utc), "ends_at": datetime(2026, 11, 23, 17, 45, tzinfo=timezone.utc), "detail": "Chamber Library · Citing Prabhakar Tewari & Section 483 BNSS parity grounds"},
            {"title": "Interim Injunction Arguments (Exhibit 5 Application)", "matter_id": matters_map["Kulkarni v. Patil"].id, "proceeding_id": proceedings_map["DEMO-CS-22-118"].id, "kind": CalendarEventKind.HEARING, "status": CalendarEventStatus.CONFIRMED, "starts_at": datetime(2026, 11, 24, 11, 0, tzinfo=timezone.utc), "ends_at": datetime(2026, 11, 24, 12, 30, tzinfo=timezone.utc), "detail": "Court Hall 3 · Civil Judge Senior Division Pune · Arguments on temporary injunction"},
            {"title": "RTS Revenue Appeal Inquiry · Gat 214 Mutation Objection", "matter_id": matters_map["Deshpande family mutation"].id, "proceeding_id": proceedings_map["DEMO-MUT-26-009"].id, "kind": CalendarEventKind.HEARING, "status": CalendarEventStatus.CONFIRMED, "starts_at": datetime(2026, 11, 24, 15, 0, tzinfo=timezone.utc), "ends_at": datetime(2026, 11, 24, 16, 30, tzinfo=timezone.utc), "detail": "SDO Revenue Court Haveli · Inquiry on legal heir mutation ferfar entry 24/2026"},
            {"title": "Sub-Registrar Physical Index-II & Encumbrance Verification", "matter_id": matters_map["Shinde property due diligence"].id, "kind": CalendarEventKind.OFFICE_VISIT, "status": CalendarEventStatus.CONFIRMED, "starts_at": datetime(2026, 11, 25, 10, 0, tzinfo=timezone.utc), "ends_at": datetime(2026, 11, 25, 11, 30, tzinfo=timezone.utc), "detail": "Sub-Registrar Haveli No. 3 · Verification of 30-year registered deeds for CTS 109 Wakad"},
            {"title": "Drafting Title Search Certificate & 30-Year Chain Scrutiny", "matter_id": matters_map["Shinde property due diligence"].id, "kind": CalendarEventKind.FOCUS_BLOCK, "status": CalendarEventStatus.CONFIRMED, "starts_at": datetime(2026, 11, 25, 14, 30, tzinfo=timezone.utc), "ends_at": datetime(2026, 11, 25, 16, 0, tzinfo=timezone.utc), "detail": "Chamber · Reconciling 1994 partition with 2018 development agreement"},
            {"title": "Criminal Remand & Police Diary Production", "matter_id": matters_map["State v. Rohan Deshmukh"].id, "proceeding_id": proceedings_map["DEMO-CR-26-041"].id, "kind": CalendarEventKind.HEARING, "status": CalendarEventStatus.CONFIRMED, "starts_at": datetime(2026, 11, 26, 11, 30, tzinfo=timezone.utc), "ends_at": datetime(2026, 11, 26, 13, 0, tzinfo=timezone.utc), "detail": "Court Hall 12 · JMFC Shivajinagar Pune · Physical production from Yerwada Central Jail"},
            {"title": "Village Form 7/12 & Ferfar Verification Conference", "matter_id": matters_map["Deshpande family mutation"].id, "kind": CalendarEventKind.OFFICE_VISIT, "status": CalendarEventStatus.TENTATIVE, "starts_at": datetime(2026, 11, 26, 15, 30, tzinfo=timezone.utc), "ends_at": datetime(2026, 11, 26, 16, 45, tzinfo=timezone.utc), "detail": "Chamber No. 14 · Nikhil Deshpande · Talathi record cross-verification"},
            {"title": "Cross-Examination Questionnaire Preparation", "matter_id": matters_map["Kulkarni v. Patil"].id, "kind": CalendarEventKind.FOCUS_BLOCK, "status": CalendarEventStatus.CONFIRMED, "starts_at": datetime(2026, 11, 27, 10, 45, tzinfo=timezone.utc), "ends_at": datetime(2026, 11, 27, 12, 15, tzinfo=timezone.utc), "detail": "Chamber · Special Civil Suit · Deposition strategy on partition deed"},
            {"title": "MahaRERA Conciliation Bench Session", "matter_id": matters_map["Shinde property due diligence"].id, "kind": CalendarEventKind.HEARING, "status": CalendarEventStatus.AWAITED, "starts_at": datetime(2026, 11, 27, 14, 30, tzinfo=timezone.utc), "ends_at": datetime(2026, 11, 27, 16, 0, tzinfo=timezone.utc), "detail": "MahaRERA Pune Camp · Conciliation Bench No. 2 · Sector 4 Buyer Dispute"},
            {"title": "Weekly Chamber Case Review & Next Week Cause List Scrutiny", "matter_id": matters_map["Kulkarni v. Patil"].id, "kind": CalendarEventKind.FOCUS_BLOCK, "status": CalendarEventStatus.CONFIRMED, "starts_at": datetime(2026, 11, 28, 10, 30, tzinfo=timezone.utc), "ends_at": datetime(2026, 11, 28, 12, 30, tzinfo=timezone.utc), "detail": "Library Conference Room · Managing Advocate & Associate Counsel review"},
            {"title": "Charge Framing & Sessions Trial Arguments", "matter_id": matters_map["State v. Rohan Deshmukh"].id, "proceeding_id": proceedings_map["DEMO-CR-26-041"].id, "kind": CalendarEventKind.HEARING, "status": CalendarEventStatus.CONFIRMED, "starts_at": datetime(2026, 12, 2, 11, 0, tzinfo=timezone.utc), "ends_at": datetime(2026, 12, 2, 12, 30, tzinfo=timezone.utc), "detail": "Court Hall 7 · Sessions Court Pune · Charge framing hearing"},
            {"title": "Pronouncement of Order on Exhibit 5 Injunction", "matter_id": matters_map["Kulkarni v. Patil"].id, "proceeding_id": proceedings_map["DEMO-CS-22-118"].id, "kind": CalendarEventKind.HEARING, "status": CalendarEventStatus.CONFIRMED, "starts_at": datetime(2026, 12, 4, 15, 0, tzinfo=timezone.utc), "ends_at": datetime(2026, 12, 4, 16, 30, tzinfo=timezone.utc), "detail": "Court Hall 3 · Civil Judge Senior Division Pune · Interim status quo order"},
            {"title": "RTS Final Hearing & Say Scrutiny", "matter_id": matters_map["Deshpande family mutation"].id, "proceeding_id": proceedings_map["DEMO-MUT-26-009"].id, "kind": CalendarEventKind.HEARING, "status": CalendarEventStatus.AWAITED, "starts_at": datetime(2026, 12, 7, 14, 0, tzinfo=timezone.utc), "ends_at": datetime(2026, 12, 7, 15, 30, tzinfo=timezone.utc), "detail": "SDO Revenue Court Haveli · Final order on Gat 214 ferfar"},
            {"title": "Sub-Registrar Registration & Execution Attendance", "matter_id": matters_map["Shinde property due diligence"].id, "kind": CalendarEventKind.OFFICE_VISIT, "status": CalendarEventStatus.CONFIRMED, "starts_at": datetime(2026, 12, 10, 11, 0, tzinfo=timezone.utc), "ends_at": datetime(2026, 12, 10, 12, 30, tzinfo=timezone.utc), "detail": "Sub-Registrar Haveli No. 3 · Registered deed execution & thumb impression"}
        ]
        for spec in cal_specs:
            if not db.scalar(select(CalendarEvent).where(CalendarEvent.workspace_id == workspace.id, CalendarEvent.title == spec["title"])):
                db.add(CalendarEvent(workspace_id=workspace.id, owner_id=user.id, **spec))

        # 6. Seed Documents (with actual content)
        doc_specs = [
            {"name": "Remand order · 12 Nov 2026.pdf", "matter": "State v. Rohan Deshmukh", "state": DocumentState.REVIEW, "content": "ORDER DATED 12.11.2026: Accused produced from custody. Remand extended till 16.11.2026. Bail application listed for arguments on 13.11.2026."},
            {"name": "Reply to mutation objection.docx", "matter": "Deshpande family mutation", "state": DocumentState.REVIEW, "content": "BEFORE THE HON'BLE TAHSILDAR, HAVELI\nREPLY TO MUTATION OBJECTION: 1. The objectors have no locus standi in Gat 214/3."},
            {"name": "Title chain summary 2008–2025.pdf", "matter": "Shinde property due diligence", "state": DocumentState.APPROVED, "content": "TITLE CHAIN REPORT: CTS 109, Wakad, Pune. Clear marketable title verified with Sub-Registrar index entries 2008-2025."},
            {"name": "Affidavit of evidence.pdf", "matter": "Kulkarni v. Patil", "state": DocumentState.FINAL, "content": "AFFIDAVIT IN SUPPORT OF PLAINTIFF'S EVIDENCE:\nI, Meera Kulkarni, age 52, solemnly affirm that the ancestral partition card dated 1984 remains undisturbed."},
        ]
        for dspec in doc_specs:
            if not db.scalar(select(Document).where(Document.workspace_id == workspace.id, Document.name == dspec["name"])):
                if dspec["name"].lower().endswith(".pdf"):
                    content_bytes = create_valid_pdf_bytes(dspec["name"], dspec["content"])
                    mime_type = "application/pdf"
                else:
                    content_bytes = dspec["content"].encode("utf-8")
                    mime_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document" if dspec["name"].endswith(".docx") else "text/plain"

                checksum = hashlib.sha256(content_bytes).hexdigest()
                key = f"{workspace.id}/{uuid4()}-{dspec['name']}"
                dest = storage_path(key)
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(content_bytes)
                db.add(Document(
                    workspace_id=workspace.id,
                    matter_id=matters_map[dspec["matter"]].id,
                    uploaded_by_id=user.id,
                    name=dspec["name"],
                    mime_type=mime_type,
                    storage_key=key,
                    checksum=checksum,
                    size_bytes=len(content_bytes),
                    version=1,
                    state=dspec["state"],
                    extracted_text=dspec["content"]
                ))

        # 7. Seed Discussions
        disc_specs = [
            {"title": "Bail strategy conference", "matter": "State v. Rohan Deshmukh", "body": "Discussed parity grounds with co-accused granted bail last week. Senior advocate will lead arguments on lack of recovery from custody.", "visibility": NoteVisibility.MANAGING_ADVOCATE},
            {"title": "Mutation objection review", "matter": "Deshpande family mutation", "body": "Reviewed revenue record of rights. The objection raised under Section 149 MLRC is time-barred by 45 days.", "visibility": NoteVisibility.WORKSPACE},
            {"title": "Title chain gap assessment", "matter": "Shinde property due diligence", "body": "Found minor name variation in 2012 release deed. Advised client to obtain clarifying declaration affidavit.", "visibility": NoteVisibility.WORKSPACE},
        ]
        for dspec in disc_specs:
            if not db.scalar(select(DiscussionNote).where(DiscussionNote.workspace_id == workspace.id, DiscussionNote.title == dspec["title"])):
                db.add(DiscussionNote(
                    workspace_id=workspace.id,
                    matter_id=matters_map[dspec["matter"]].id,
                    author_id=user.id,
                    title=dspec["title"],
                    body=dspec["body"],
                    visibility=dspec["visibility"]
                ))

        # 8. Seed Invoices & Expenses
        inv_specs = [
            {"invoice_number": "INV-2026-001", "title": "Advance fee - Bail hearing", "kind": InvoiceKind.PAYMENT, "amount": 35000, "status": InvoiceStatus.PAID, "matter": "State v. Rohan Deshmukh", "client": "Rohan Deshmukh", "notes": "Initial advance received for court arguments."},
            {"invoice_number": "EXP-2026-014", "title": "Court fee & stamp expense", "kind": InvoiceKind.EXPENSE, "amount": 4500, "status": InvoiceStatus.ISSUED, "matter": "Kulkarni v. Patil", "client": "Meera Kulkarni", "notes": "Civil court fee stamps purchased for affidavit evidence."},
            {"invoice_number": "INV-2026-002", "title": "Stage invoice - Title search", "kind": InvoiceKind.INVOICE, "amount": 48000, "status": InvoiceStatus.ISSUED, "matter": "Shinde property due diligence", "client": "Anaya Shinde", "notes": "Title verification report and 30-year search charges."},
            {"invoice_number": "EXP-2026-009", "title": "Travel reimbursement - Haveli visit", "kind": InvoiceKind.EXPENSE, "amount": 2800, "status": InvoiceStatus.PAID, "matter": "Deshpande family mutation", "client": "Nikhil Deshpande", "notes": "Travel to Haveli Tahsildar office for record inspection."},
        ]
        for ispec in inv_specs:
            if not db.scalar(select(Invoice).where(Invoice.workspace_id == workspace.id, Invoice.invoice_number == ispec["invoice_number"])):
                db.add(Invoice(
                    workspace_id=workspace.id,
                    matter_id=matters_map[ispec["matter"]].id,
                    client_id=clients_map[ispec["client"]].id,
                    invoice_number=ispec["invoice_number"],
                    title=ispec["title"],
                    kind=ispec["kind"],
                    amount=ispec["amount"],
                    status=ispec["status"],
                    due_date=now + timedelta(days=12),
                    notes=ispec["notes"],
                ))

        # 9. Seed Venues & Forums
        venue_specs = [
            {"title": "Pune District & Sessions Court", "venue_type": "court", "location": "Shivajinagar, Pune 411005", "district": "Pune", "phone": "+91 20 2553 1234"},
            {"title": "Civil Court Senior Division", "venue_type": "court", "location": "Shivajinagar Court Complex, Pune 411005", "district": "Pune", "phone": "+91 20 2553 5678"},
            {"title": "Tahsildar & Executive Magistrate Office", "venue_type": "tehsil_office", "location": "Haveli, Pune", "district": "Pune", "phone": "+91 20 2447 9012"},
            {"title": "Sub-Registrar Haveli No. 3", "venue_type": "sub_registrar", "location": "Bhavani Peth, Pune", "district": "Pune", "phone": "+91 20 2634 3456"},
        ]
        venues_map: dict[str, Venue] = {}
        for vspec in venue_specs:
            v = db.scalar(select(Venue).where(Venue.workspace_id == workspace.id, Venue.title == vspec["title"]))
            if not v:
                v = Venue(workspace_id=workspace.id, **vspec)
                db.add(v)
                db.flush()
            else:
                v.venue_type = vspec["venue_type"]
                v.location = vspec["location"]
            venues_map[v.title] = v

        # 10. Seed Land Records & Property Documentation
        land_specs = [
            {"title": "Survey 48/2 · CTS 109 Wakad Residential Parcel", "matter": "Shinde property due diligence", "status": "verified", "record_type": "7/12 Extract & CTS", "reference": "CTS-109-WAKAD", "village": "Wakad", "taluka": "Mulshi", "district": "Pune", "source": "Mahabhumi / IGR Maharashtra", "notes": "30-year search conducted. Clean title chain from 1994 registered partition deed."},
            {"title": "Gat 214/3 Ferfar Mutation Entry 24/2026", "matter": "Deshpande family mutation", "status": "under_review", "record_type": "Ferfar 6-D", "reference": "FERFAR-24-2026", "village": "Haveli", "taluka": "Haveli", "district": "Pune", "source": "Haveli Talathi Office", "notes": "Objection filed under Section 149 MLRC against unauthorized entry."},
        ]
        for lspec in land_specs:
            l = db.scalar(select(LandRecord).where(LandRecord.workspace_id == workspace.id, LandRecord.reference == lspec["reference"]))
            if not l:
                db.add(LandRecord(
                    workspace_id=workspace.id,
                    matter_id=matters_map[lspec["matter"]].id,
                    title=lspec["title"],
                    status=lspec["status"],
                    record_type=lspec["record_type"],
                    reference=lspec["reference"],
                    village=lspec["village"],
                    taluka=lspec["taluka"],
                    district=lspec["district"],
                    source=lspec["source"],
                    notes=lspec["notes"],
                ))
            else:
                l.status = lspec["status"]

        # 11. Seed Bail Applications
        bail_specs = [
            {"title": "Regular Bail Application u/s 439 CrPC / 483 BNSS", "matter": "State v. Rohan Deshmukh", "proceeding": "DEMO-CR-26-041", "status": "hearing", "application_type": "Regular Bail", "reference": "DEMO-CR-26-041", "police_station": "Shivajinagar Police Station", "custody_at": now - timedelta(days=14), "next_date": now + timedelta(hours=2), "notes": "Parity grounds with co-accused granted bail on 20 Nov. Recovery of mobile device was solely from co-accused. Pre-trial detention unjustified under Arnesh Kumar guidelines."},
        ]
        for bspec in bail_specs:
            b = db.scalar(select(BailApplication).where(BailApplication.workspace_id == workspace.id, BailApplication.reference == bspec["reference"]))
            if not b:
                db.add(BailApplication(
                    workspace_id=workspace.id,
                    matter_id=matters_map[bspec["matter"]].id,
                    proceeding_id=proceedings_map[bspec["proceeding"]].id,
                    title=bspec["title"],
                    status=bspec["status"],
                    application_type=bspec["application_type"],
                    reference=bspec["reference"],
                    police_station=bspec["police_station"],
                    custody_at=bspec["custody_at"],
                    next_date=bspec["next_date"],
                    notes=bspec["notes"],
                ))
            else:
                b.status = bspec["status"]

        db.commit()
        print(f"Full workspace seed complete for {email} in workspace {workspace.slug}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Create and fully seed a local managing advocate account and workspace")
    parser.add_argument("--email", default=get_settings().admin_email.strip() or "advocate@example.com")
    parser.add_argument("--password")
    parser.add_argument("--name", default="Mangesh Kokane")
    args = parser.parse_args()
    password = args.password or getpass("Managing advocate password: ")
    if len(password) < 12:
        parser.error("Use a password with at least 12 characters.")
    seed(args.email, password, args.name)
