from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.db import Base, get_db
from app.main import app
from app.models import User, UserRole, Workspace, WorkspaceMembership

API = "/api/v1"


@pytest.fixture
def workspace_api(tmp_path, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "admin_email", "admin@example.com")
    monkeypatch.setattr(settings, "jwt_secret_key", "test-key-for-workflow-integration-checks")
    engine = create_engine(f"sqlite:///{tmp_path / 'workspace.db'}")

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _):
        connection.execute("PRAGMA foreign_keys = ON")

    Base.metadata.create_all(engine)

    def sessions():
        with Session(engine) as db:
            yield db

    monkeypatch.setitem(app.dependency_overrides, get_db, sessions)
    with Session(engine) as db:
        space = Workspace(name="Workflow test", slug="workflow-test")
        admin = User(email="admin@example.com", full_name="Test Advocate", role=UserRole.MANAGING_ADVOCATE,
                     password_hash=hash_password("test-strong-password"))
        db.add_all([space, admin])
        db.flush()
        db.add(WorkspaceMembership(workspace_id=space.id, user_id=admin.id, role=admin.role))
        db.commit()

    client = TestClient(app)
    login = client.post(API + "/auth/login", json={"email": "admin@example.com", "password": "test-strong-password"})
    client.headers["Authorization"] = "Bearer " + login.json()["access_token"]
    yield client
    engine.dispose()


def success(response, code=200):
    assert response.status_code == code, response.text
    return response.json()


def case_fixture(client, title="Test matter"):
    party = success(client.post(API + "/clients", json={"name": "Test client"}), 201)
    matter = success(client.post(API + "/matters", json={"title": title, "practice_area": "Civil", "client_id": party["id"]}), 201)
    case = success(client.post(API + "/proceedings", json={"title": "Test case", "forum": "District Court", "matter_id": matter["id"]}), 201)
    return party, matter, case


def test_task_dependencies_subtasks_and_reminders(workspace_api):
    client = workspace_api
    _, matter, case = case_fixture(client)
    _, other_matter, _ = case_fixture(client, "Unrelated matter")
    tasks = API + "/tasks"
    parent = success(client.post(tasks, json={"title": "Prepare brief", "proceeding_id": case["id"], "owner_id": None,
        "due_at": "2026-11-15T12:00:00+05:30", "reminder_at": "2026-11-15T11:00:00+05:30"}), 201)
    assert parent["due_at"] == "2026-11-15T06:30:00Z"
    assert parent["reminder_at"] == "2026-11-15T05:30:00Z"
    assert parent["owner_id"] is None
    child = success(client.post(tasks, json={"parent_task_id": parent["id"], "title": "A"}), 201)
    assert child["proceeding_id"] == case["id"] and child["matter_id"] == matter["id"]
    other = success(client.post(tasks, json={"title": "Other task", "matter_id": other_matter["id"]}), 201)
    unrelated = tasks + "/" + other["id"]
    parent_url, child_url = tasks + "/" + parent["id"], tasks + "/" + child["id"]
    assert client.patch(unrelated, json={"depends_on": [parent["id"]]}).status_code == 422
    assert client.patch(child_url, json={"depends_on": [parent["id"]]}).status_code == 422
    assert client.patch(parent_url, json={"status": "completed"}).status_code == 409
    assert client.delete(parent_url).status_code == 409
    blocker = success(client.post(tasks, json={"title": "Collect files", "matter_id": matter["id"]}), 201)
    blocker_url = tasks + "/" + blocker["id"]
    assert success(client.patch(parent_url, json={"depends_on": [blocker["id"]]}))["depends_on"] == [blocker["id"]]
    assert client.patch(blocker_url, json={"depends_on": [parent["id"]]}).status_code == 422
    success(client.patch(child_url, json={"status": "completed"}))
    assert client.patch(parent_url, json={"status": "completed"}).status_code == 409
    success(client.patch(blocker_url, json={"status": "completed"}))
    assert success(client.patch(parent_url, json={"status": "completed"}))["completed_at"]
    assert client.patch(child_url, json={"status": "planned"}).status_code == 409
    assert client.patch(blocker_url, json={"status": "planned"}).status_code == 409
    assert success(client.patch(parent_url, json={"status": "planned", "reminder_at": None}))["completed_at"] is None
    assert success(client.get(parent_url))["reminder_at"] is None
    assert client.delete(child_url).status_code == 204
    assert client.delete(blocker_url).status_code == 204
    assert success(client.get(parent_url))["depends_on"] == []


def test_hearing_is_atomic_and_rescheduling_updates_case(workspace_api):
    client = workspace_api
    party, matter, case = case_fixture(client)
    second = success(client.post(API + "/clients", json={"name": "Additional party"}), 201)
    case_url = API + "/proceedings/" + case["id"]
    success(client.patch(case_url, json={"additional_client_ids": [second["id"]]}))
    calendar = API + "/calendar"
    start = "2026-11-14T10:00:00+05:30"
    source = success(client.post(calendar, json={"title": "First hearing", "kind": "hearing", "proceeding_id": case["id"],
        "starts_at": start, "ends_at": "2026-11-14T11:00:00+05:30", "room": "Room 7",
        "checklist": [{"id": str(uuid4()), "title": "Bring brief", "done": True}]}), 201)
    assert source["matter_id"] == matter["id"]
    assert success(client.get(calendar + "/" + source["id"]))["checklist"][0]["done"]
    assert client.patch(calendar + "/" + source["id"], json={"ends_at": start}).status_code == 422
    hearing_payload = {"request_id": str(uuid4()), "title": "First outcome", "summary": "Adjourned", "proceeding_id": case["id"],
        "event_id": source["id"], "held_at": start, "status": "tentative", "follow_up": True,
        "next_date": "2026-11-15T09:30:00+05:30", "next_action": "Review evidence"}
    hearings = API + "/hearings"
    assert client.post(hearings, json=hearing_payload).status_code == 422
    assert success(client.get(hearings)) == []
    assert success(client.get(API + "/tasks")) == []
    hearing_payload["client_ids"] = [party["id"], second["id"]]
    saved = success(client.post(hearings, json=hearing_payload), 201)
    duplicate = success(client.post(hearings, json=hearing_payload), 201)
    assert duplicate["event"]["id"] == saved["event"]["id"]
    assert duplicate["task"]["id"] == saved["task"]["id"]
    assert saved["event"]["room"] == "Room 7"
    assert saved["task"]["title"] == "Review evidence"
    assert saved["proceeding"]["next_date"] == "2026-11-15T04:00:00Z"
    assert client.post(hearings, json={**hearing_payload, "request_id": str(uuid4())}).status_code == 409
    assert client.patch(case_url, json={"additional_client_ids": []}).status_code == 409
    hearing_url = hearings + "/" + saved["entry"]["id"]
    event_url = calendar + "/" + saved["event"]["id"]
    new_time = "2026-11-16T08:00:00Z"
    success(client.patch(event_url, json={"starts_at": new_time, "ends_at": "2026-11-16T09:00:00Z"}))
    assert success(client.get(hearing_url))["next_date"] == new_time
    assert success(client.get(case_url))["next_date"] == new_time
    cleared = success(client.patch(hearing_url, json={"status": "awaited"}))
    assert cleared["removed_event_id"] == saved["event"]["id"]
    assert cleared["proceeding"]["next_date"] is None
    assert cleared["task"]["id"] == saved["task"]["id"]
    assert client.get(event_url).status_code == 404
    assert client.delete(case_url).status_code == 409

    invite = success(client.post(API + "/auth/team", json={"email": "associate@example.com", "full_name": "Test Associate"}), 201)
    member = success(client.post(API + "/auth/activate", json={"token": invite["token"], "password": "member-test-password"}))
    headers = {"Authorization": "Bearer " + member["access_token"]}
    assert client.get(hearing_url, headers=headers).status_code == 200
    assert client.patch(hearing_url, headers=headers, json={"summary": "Write disallowed"}).status_code == 403
    success(client.patch(API + "/matters/" + matter["id"], json={"restricted": True}))
    for item in (hearings, calendar, API + "/tasks"):
        assert success(client.get(item, headers=headers)) == []
    assert client.get(hearing_url, headers=headers).status_code == 404


def test_documents_registers_discussions_and_finance(workspace_api, tmp_path, monkeypatch):
    client = workspace_api
    monkeypatch.setattr(get_settings(), "storage_dir", str(tmp_path / "files"))
    party, matter, case = case_fixture(client)
    matter_id, case_id = matter["id"], case["id"]
    land = success(client.post(API + "/land", json={"title": "Land extract", "matter_id": matter_id,
        "proceeding_id": case_id, "record_type": "7/12 extract", "reference": "Survey 1", "village": "Pune"}), 201)
    land_url = API + "/land/" + land["id"]
    bail = success(client.post(API + "/bail", json={"title": "Bail filing", "proceeding_id": case_id,
        "application_type": "regular", "custody_at": "2026-11-15T10:00:00+05:30"}), 201)
    assert bail["custody_at"] == "2026-11-15T04:30:00Z"
    assert success(client.patch(API + "/bail/" + bail["id"], json={"status": "filed"}))["status"] == "filed"
    note = success(client.post(API + "/discussions", json={"title": "Private conference", "body": "Private matter note.",
        "proceeding_id": case_id, "visibility": "managing_advocate"}), 201)
    note_url = API + "/discussions/" + note["id"]
    assert success(client.get(note_url))["matter_id"] == matter_id
    created = success(client.post(API + "/finance/invoices", json={"title": "Professional fees", "kind": "quote",
        "invoice_number": "Q-111", "amount": 5000, "status": "issued", "matter_id": matter_id}), 201)
    assert created["client_id"] == party["id"]
    assert client.patch(API + "/finance/invoices/" + created["id"], json={"status": "paid"}).status_code == 422
    event = success(client.post(API + "/calendar", json={"title": "Client meeting", "kind": "office_visit", "matter_id": matter_id,
        "starts_at": "2026-11-14T05:00:00Z", "ends_at": "2026-11-14T06:00:00Z"}), 201)
    destination = API + "/documents/upload"
    upload = {"file": ("brief.txt", b"Original confidential brief", "text/plain")}
    assert client.post(destination, files=upload, data={"require_link": "true"}).status_code == 422
    assert not (tmp_path / "files").exists()
    document = success(client.post(destination, files=upload, data={"land_record_id": land["id"],
        "attach_event_id": event["id"], "state": "draft", "require_link": "true"}), 201)
    document_url = API + "/documents/" + document["id"]
    assert document["matter_id"] == matter_id and document["proceeding_id"] == case_id
    assert document["state"] == "draft"
    assert client.get(document_url + "/content").content == b"Original confidential brief"
    event_url = API + "/calendar/" + event["id"]
    assert success(client.get(event_url))["required_document_ids"] == [document["id"]]
    assert success(client.patch(document_url, json={"state": "final"}))["state"] == "final"
    _, other_matter, _ = case_fixture(client)
    assert client.patch(land_url, json={"matter_id": other_matter["id"], "proceeding_id": None}).status_code == 409
    assert client.delete(land_url).status_code == 204
    assert success(client.get(document_url))["land_record_id"] is None
    assert client.get(document_url + "/content").status_code == 200

    invite = success(client.post(API + "/auth/team", json={"email": "associate@example.com", "full_name": "Test Associate"}), 201)
    member = success(client.post(API + "/auth/activate", json={"token": invite["token"], "password": "member-test-password"}))
    headers = {"Authorization": "Bearer " + member["access_token"]}
    assert client.get(note_url, headers=headers).status_code == 404
    assert client.get(API + "/finance/invoices", headers=headers).status_code == 403
    assert client.get(document_url + "/content", headers=headers).status_code == 200
    success(client.patch(note_url, json={"visibility": "workspace"}))
    assert client.get(note_url, headers=headers).status_code == 200
    success(client.patch(API + "/matters/" + matter_id, json={"restricted": True}))
    assert client.get(note_url, headers=headers).status_code == 404
    assert client.get(document_url + "/content", headers=headers).status_code == 404
    assert success(client.get(API + "/documents", headers=headers)) == []


def test_reminder_delivery_uses_current_schedule_and_retries(workspace_api, monkeypatch):
    from datetime import datetime, timedelta, timezone

    from app.notification_worker import dispatch

    client = workspace_api
    monkeypatch.setattr(get_settings(), "fcm_project_id", "test-advo")
    monkeypatch.setattr(get_settings(), "fcm_web_origin", "https://example.test")
    response = client.put(API + "/push/device", json={"installation_id": "installationForTest001"})
    assert response.status_code == 204, response.text
    now = datetime(2026, 11, 14, 6, tzinfo=timezone.utc)
    tasks = API + "/tasks"
    one = success(client.post(tasks, json={"title": "Remind once", "reminder_at": (now - timedelta(minutes=1)).isoformat()}), 201)
    two = success(client.post(tasks, json={"title": "Already done", "status": "completed", "reminder_at": now.isoformat()}), 201)
    assert two["completed_at"]
    start = now + timedelta(minutes=10)
    calendar = API + "/calendar"
    appointment = success(client.post(calendar, json={"title": "Appointment reminder", "kind": "office_visit",
        "starts_at": start.isoformat(), "ends_at": (start + timedelta(hours=1)).isoformat(), "reminder_minutes": 15}), 201)
    event_url = calendar + "/" + appointment["id"]
    later = now + timedelta(hours=2)
    success(client.patch(event_url, json={"starts_at": later.isoformat(), "ends_at": (later + timedelta(hours=1)).isoformat()}))

    def run(sender, clock):
        dependency = app.dependency_overrides[get_db]()
        db = next(dependency)
        try:
            return dispatch(db, sender, clock)
        finally:
            dependency.close()

    calls = []

    def send(installation, key, destination):
        calls.append((installation, key, destination))
        return True

    def transient_failure(*args):
        raise OSError("Test provider unavailable")

    assert run(transient_failure, now) == (0, 1)
    assert run(send, now) == (1, 0)
    assert calls[0][2] == "Tasks"
    assert run(send, now) == (0, 0)
    success(client.patch(tasks + "/" + one["id"], json={"reminder_at": later.isoformat()}))
    assert run(send, later - timedelta(minutes=5)) == (1, 0)
    assert calls[-1][2] == "Calendar"
    assert run(send, later) == (1, 0)
    assert calls[-1][2] == "Tasks"
    assert client.post(API + "/push/device/remove", json={"installation_id": "installationForTest001"}).status_code == 204
    assert run(send, later) == (0, 0)


def test_document_custom_name_rename_unlink_and_delete(workspace_api):
    client = workspace_api
    party, matter, case = case_fixture(client)
    destination = API + "/documents/upload"

    # 1. Upload with custom name and optional matter link
    upload_file = {"file": ("scan_001.pdf", b"%PDF-1.4 sample content", "application/pdf")}
    doc = success(client.post(destination, files=upload_file, data={
        "name": "Bail Application - Court Copy",
        "matter_id": matter["id"],
        "state": "review"
    }), 201)
    assert doc["name"] == "Bail Application - Court Copy.pdf"
    assert doc["matter_id"] == matter["id"]
    assert doc["state"] == "review"

    # 2. Rename document via PATCH
    doc_url = API + "/documents/" + doc["id"]
    updated = success(client.patch(doc_url, json={"name": "Bail Application - Final Signed.pdf", "state": "final"}))
    assert updated["name"] == "Bail Application - Final Signed.pdf"
    assert updated["state"] == "final"

    # 3. Unlink matter (make it general chamber document)
    unlinked = success(client.patch(doc_url, json={"matter_id": None}))
    assert unlinked["matter_id"] is None

    # 4. Re-link to matter
    relinked = success(client.patch(doc_url, json={"matter_id": matter["id"]}))
    assert relinked["matter_id"] == matter["id"]

    # 5. Delete document
    assert client.delete(doc_url).status_code == 204
    assert client.get(doc_url).status_code == 404

