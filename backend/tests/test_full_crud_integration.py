from __future__ import annotations

from datetime import datetime, timezone, timedelta
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.db import Base, get_db
from app.main import app
from app.models import User, UserRole, Workspace, WorkspaceMembership

BASE = "/api/v1"


def test_full_system_crud_integration(tmp_path, monkeypatch):
    """
    Exhaustive integration test covering full CRUD operations, filters,
    relationships, dependencies, and state transitions across:
    1. Auth & Team
    2. Clients
    3. Matters & Stage transitions
    4. Proceedings
    5. Tasks & Dependencies
    6. Calendar
    7. Documents & Viewer
    8. Discussions
    9. Finance / Invoices
    10. Venues, Land & Bail registers
    """
    settings = get_settings()
    monkeypatch.setattr(settings, "admin_email", "admin@kokane-law.com")
    monkeypatch.setattr(settings, "jwt_secret_key", "test-secret-for-full-crud-verification")
    engine = create_engine(f"sqlite:///{tmp_path / 'full_crud.db'}", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)

    def override_db():
        with Session(engine) as db:
            yield db

    monkeypatch.setitem(app.dependency_overrides, get_db, override_db)

    with Session(engine) as db:
        workspace = Workspace(name="Kokane Associates", slug="kokane-associates")
        admin = User(
            email="admin@kokane-law.com",
            full_name="Adv. Mangesh Kokane",
            role=UserRole.MANAGING_ADVOCATE,
            password_hash=hash_password("ChambersPass2026!"),
            is_active=True,
        )
        associate = User(
            email="associate@kokane-law.com",
            full_name="Adv. Aniket Joshi",
            role=UserRole.ASSOCIATE,
            password_hash=hash_password("AssociatePass123!"),
            is_active=True,
        )
        db.add_all([workspace, admin, associate])
        db.flush()
        db.add(WorkspaceMembership(workspace_id=workspace.id, user_id=admin.id, role=UserRole.MANAGING_ADVOCATE))
        db.add(WorkspaceMembership(workspace_id=workspace.id, user_id=associate.id, role=UserRole.ASSOCIATE))
        db.commit()

    client = TestClient(app)

    # 1. Authentication
    login_res = client.post(f"{BASE}/auth/login", json={"email": "admin@kokane-law.com", "password": "ChambersPass2026!"})
    assert login_res.status_code == 200, f"Login failed: {login_res.text}"
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    me_res = client.get(f"{BASE}/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "admin@kokane-law.com"

    team_res = client.get(f"{BASE}/auth/team", headers=headers)
    assert team_res.status_code == 200
    assert len(team_res.json()) == 2

    # 2. Clients CRUD
    c_res = client.post(f"{BASE}/clients", headers=headers, json={
        "name": "Vikram Adhav",
        "email": "vikram.adhav@example.com",
        "phone": "+91 98220 55443",
        "preferred_language": "Marathi",
        "client_type": "individual",
        "city": "Pune",
        "state": "Maharashtra",
        "pan_number": "ABCDE1234F",
        "notes": "Referred for commercial land dispute."
    })
    assert c_res.status_code == 201, f"Create client failed: {c_res.text}"
    client_id = c_res.json()["id"]

    # Read client
    c_read = client.get(f"{BASE}/clients/{client_id}", headers=headers)
    assert c_read.status_code == 200
    assert c_read.json()["name"] == "Vikram Adhav"
    assert c_read.json()["pan_number"] == "ABCDE1234F"

    # Search client
    c_list = client.get(f"{BASE}/clients?q=Vikram", headers=headers)
    assert c_list.status_code == 200
    assert len(c_list.json()) == 1

    # Update client
    c_update = client.patch(f"{BASE}/clients/{client_id}", headers=headers, json={
        "address": "Bungalow 12, Baner Road, Pune",
        "pincode": "411045"
    })
    assert c_update.status_code == 200
    assert c_update.json()["address"] == "Bungalow 12, Baner Road, Pune"

    # 3. Matters CRUD & Stage Progression
    m_res = client.post(f"{BASE}/matters", headers=headers, json={
        "title": "Adhav v. Municipal Corporation",
        "client_id": client_id,
        "practice_area": "Revenue / Land",
        "court_forum": "Civil Court Senior Division Pune",
        "case_number": "SCS-2026-904",
        "current_stage": "Pleading & Written Statement",
        "priority": "high",
        "status": "active"
    })
    assert m_res.status_code == 201, f"Create matter failed: {m_res.text}"
    matter_id = m_res.json()["id"]

    # Read matter
    m_read = client.get(f"{BASE}/matters/{matter_id}", headers=headers)
    assert m_read.status_code == 200
    assert m_read.json()["title"] == "Adhav v. Municipal Corporation"

    # Test matter status lifecycle and aliases
    up_pending = client.patch(f"{BASE}/matters/{matter_id}", headers=headers, json={"status": "pending"})
    assert up_pending.status_code == 200
    assert up_pending.json()["status"] == "pending"

    up_pick_later = client.patch(f"{BASE}/matters/{matter_id}", headers=headers, json={"status": "pick_later"})
    assert up_pick_later.status_code == 200
    assert up_pick_later.json()["status"] == "deprioritised"

    up_stayed = client.patch(f"{BASE}/matters/{matter_id}", headers=headers, json={"status": "stayed"})
    assert up_stayed.status_code == 200
    assert up_stayed.json()["status"] == "blocked"

    m_filter = client.get(f"{BASE}/matters?status=blocked", headers=headers)
    assert m_filter.status_code == 200
    assert any(m["id"] == matter_id for m in m_filter.json())

    m_filter_alias = client.get(f"{BASE}/matters?status=stayed", headers=headers)
    assert m_filter_alias.status_code == 200
    assert any(m["id"] == matter_id for m in m_filter_alias.json())

    # Advance stage and set active
    m_update = client.patch(f"{BASE}/matters/{matter_id}", headers=headers, json={
        "status": "active",
        "current_stage": "Evidence & Production",
        "priority": "critical"
    })
    assert m_update.status_code == 200
    assert m_update.json()["status"] == "active"
    assert m_update.json()["current_stage"] == "Evidence & Production"
    assert m_update.json()["priority"] == "critical"

    # 4. Proceedings CRUD
    p_res = client.post(f"{BASE}/proceedings", headers=headers, json={
        "matter_id": matter_id,
        "title": "Application for Temporary Injunction Ex. 5",
        "forum": "Civil Judge Senior Division, Pune",
        "reference": "EX-5-INJ-2026",
        "status": "Hearing scheduled",
        "location": "Court Hall 3"
    })
    assert p_res.status_code == 201, f"Create proceeding failed: {p_res.text}"
    proceeding_id = p_res.json()["id"]

    # List proceedings by matter
    p_list = client.get(f"{BASE}/proceedings?matter_id={matter_id}", headers=headers)
    assert p_list.status_code == 200
    assert len(p_list.json()) == 1

    # 5. Tasks CRUD & Dependency Graph
    now = datetime.now(timezone.utc)
    t1_res = client.post(f"{BASE}/tasks", headers=headers, json={
        "matter_id": matter_id,
        "title": "Draft reply affidavit to municipal say",
        "priority": "critical",
        "status": "in_progress",
        "due_at": (now + timedelta(days=2)).isoformat()
    })
    assert t1_res.status_code == 201
    t1_id = t1_res.json()["id"]

    t2_res = client.post(f"{BASE}/tasks", headers=headers, json={
        "matter_id": matter_id,
        "title": "File rejoinder in court hall 3",
        "priority": "high",
        "status": "planned",
        "due_at": (now + timedelta(days=4)).isoformat()
    })
    assert t2_res.status_code == 201
    t2_id = t2_res.json()["id"]

    # Connect dependency: t2 depends on t1
    dep_res = client.post(f"{BASE}/tasks/{t2_id}/dependencies", headers=headers, json={"depends_on_id": t1_id})
    assert dep_res.status_code == 200
    assert t1_id in dep_res.json()["depends_on"]

    # Update task status
    t1_done = client.patch(f"{BASE}/tasks/{t1_id}", headers=headers, json={"status": "completed"})
    assert t1_done.status_code == 200
    assert t1_done.json()["status"] == "completed"

    # Disconnect dependency
    dep_rm = client.delete(f"{BASE}/tasks/{t2_id}/dependencies/{t1_id}", headers=headers)
    assert dep_rm.status_code == 200
    assert t1_id not in dep_rm.json()["depends_on"]

    # 6. Calendar Events CRUD
    cal_res = client.post(f"{BASE}/calendar", headers=headers, json={
        "matter_id": matter_id,
        "proceeding_id": proceeding_id,
        "title": "Exhibit 5 Injunction Arguments",
        "kind": "hearing",
        "status": "confirmed",
        "starts_at": (now + timedelta(days=3)).isoformat(),
        "ends_at": (now + timedelta(days=3, hours=1)).isoformat(),
        "detail": "Court Hall 3 · Item 12 · Arguments on ad-interim relief"
    })
    assert cal_res.status_code == 201
    cal_id = cal_res.json()["id"]

    cal_list = client.get(f"{BASE}/calendar", headers=headers)
    assert cal_list.status_code == 200
    assert any(e["id"] == cal_id for e in cal_list.json())

    # 7. Documents Upload, Viewer & Lifecycle
    doc_content = b"IN THE COURT OF SENIOR CIVIL JUDGE, PUNE\nEx. 5 Application Say\nContents verified."
    upload_res = client.post(
        f"{BASE}/documents/upload",
        headers=headers,
        data={"matter_id": matter_id, "name": "Ex5_Injunction_Say.txt", "state": "review"},
        files={"file": ("Ex5_Injunction_Say.txt", doc_content, "text/plain")}
    )
    assert upload_res.status_code == 201, f"Upload document failed: {upload_res.text}"
    doc_id = upload_res.json()["id"]

    # Viewer
    v_res = client.get(f"{BASE}/documents/{doc_id}/viewer", headers=headers)
    assert v_res.status_code == 200
    assert "Ex. 5 Application Say" in v_res.json().get("text_preview", "")

    # Download
    dl_res = client.get(f"{BASE}/documents/{doc_id}/download", headers=headers)
    assert dl_res.status_code == 200
    assert dl_res.content == doc_content

    # 8. Discussions
    disc_res = client.post(f"{BASE}/discussions", headers=headers, json={
        "matter_id": matter_id,
        "title": "Municipal Corporation Say Analysis",
        "body": "MC counsel took plea of lack of statutory notice under Section 487 BPMC Act. We have acknowledgment copy.",
        "visibility": "assigned_team"
    })
    assert disc_res.status_code == 201
    disc_id = disc_res.json()["id"]

    disc_list = client.get(f"{BASE}/discussions", headers=headers)
    assert disc_list.status_code == 200
    assert any(d["id"] == disc_id for d in disc_list.json())

    # 9. Finance / Invoices
    inv_res = client.post(f"{BASE}/finance/invoices", headers=headers, json={
        "matter_id": matter_id,
        "client_id": client_id,
        "invoice_number": "INV-2026-TEST-01",
        "title": "Injunction filing and argument fee",
        "kind": "invoice",
        "amount": 25000,
        "status": "issued",
        "due_date": (now + timedelta(days=15)).isoformat(),
        "notes": "Stage payment for injunction hearing"
    })
    assert inv_res.status_code == 201
    inv_id = inv_res.json()["id"]

    # Mark paid
    inv_paid = client.patch(f"{BASE}/finance/invoices/{inv_id}", headers=headers, json={
        "status": "paid",
        "paid_at": now.isoformat()
    })
    assert inv_paid.status_code == 200
    assert inv_paid.json()["status"] == "paid"

    # 10. Venues, Land & Bail Registers
    venue_res = client.post(f"{BASE}/venues", headers=headers, json={
        "title": "Shivajinagar District & Sessions Court",
        "venue_type": "court",
        "location": "Shivajinagar, Pune 411005",
        "district": "Pune"
    })
    assert venue_res.status_code == 201
    venue_id = venue_res.json()["id"]

    venues = client.get(f"{BASE}/venues", headers=headers)
    assert venues.status_code == 200
    assert any(v["id"] == venue_id for v in venues.json())

    land_res = client.post(f"{BASE}/land", headers=headers, json={
        "matter_id": matter_id,
        "title": "Gat 412 Survey Parcel",
        "status": "verified",
        "record_type": "7/12 Extract",
        "reference": "GAT-412-PUNE",
        "village": "Baner",
        "taluka": "Haveli",
        "district": "Pune"
    })
    assert land_res.status_code == 201
    land_id = land_res.json()["id"]

    lands = client.get(f"{BASE}/land", headers=headers)
    assert lands.status_code == 200
    assert any(l["id"] == land_id for l in lands.json())

    bail_res = client.post(f"{BASE}/bail", headers=headers, json={
        "matter_id": matter_id,
        "proceeding_id": proceeding_id,
        "title": "Ad-Interim Protection Application",
        "status": "filed",
        "application_type": "Anticipatory / Protection",
        "reference": "DEMO-PROT-2026",
        "police_station": "Chaturshringi Police Station"
    })
    assert bail_res.status_code == 201
    bail_id = bail_res.json()["id"]

    bails = client.get(f"{BASE}/bail", headers=headers)
    assert bails.status_code == 200
    assert any(b["id"] == bail_id for b in bails.json())

    # 11. Cleanup and Deletion Integrity
    # A client with active linked matters/invoices cannot be deleted (returns 409 Conflict per PRD & Section 126 IEA)
    del_c_conflict = client.delete(f"{BASE}/clients/{client_id}", headers=headers)
    assert del_c_conflict.status_code == 409
    assert "linked records" in del_c_conflict.json()["detail"]

    # Delete task t2
    del_t2 = client.delete(f"{BASE}/tasks/{t2_id}", headers=headers)
    assert del_t2.status_code == 204

    # Standalone client deletion without linked records succeeds with 204
    c_temp = client.post(f"{BASE}/clients", headers=headers, json={"name": "Temporary Client", "phone": "555-0909"})
    assert c_temp.status_code == 201
    temp_id = c_temp.json()["id"]

    del_temp = client.delete(f"{BASE}/clients/{temp_id}", headers=headers)
    assert del_temp.status_code == 204

    # Confirm standalone client is deleted
    c_check = client.get(f"{BASE}/clients/{temp_id}", headers=headers)
    assert c_check.status_code == 404
