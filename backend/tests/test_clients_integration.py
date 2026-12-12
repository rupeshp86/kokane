from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.db import Base, get_db
from app.main import app
from app.models import Client, User, UserRole, Venue, Workspace, WorkspaceMembership

BASE = "/api/v1"


def test_client_persistence_and_workspace_permissions(tmp_path, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "admin_email", "admin@example.com")
    monkeypatch.setattr(settings, "jwt_secret_key", "test-key-for-client-integration-checks")
    engine = create_engine(f"sqlite:///{tmp_path / 'clients.db'}", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)

    def sessions():
        with Session(engine) as db:
            yield db

    monkeypatch.setitem(app.dependency_overrides, get_db, sessions)
    with Session(engine) as db:
        workspace = Workspace(name="Test workspace", slug="test")
        other = Workspace(name="Other workspace", slug="other")
        admin = User(email="admin@example.com", full_name="Test Advocate", role=UserRole.MANAGING_ADVOCATE,
                     password_hash=hash_password("test-strong-password"))
        db.add_all([workspace, other, admin])
        db.flush()
        db.add(WorkspaceMembership(workspace_id=workspace.id, user_id=admin.id, role=admin.role))
        other_client = Client(name="Foreign client", workspace_id=other.id)
        other_venue = Venue(title="Foreign venue", venue_type="court", location="Other city", workspace_id=other.id)
        db.add_all([other_client, other_venue])
        db.commit()
        admin_id = str(admin.id)
        other_client_id = str(other_client.id)
        other_venue_id = str(other_venue.id)

    client = TestClient(app)
    login = client.post(BASE + "/auth/login", json={"email": "admin@example.com", "password": "test-strong-password"})

    def auth(response):
        return {"Authorization": f"Bearer {response.json()['access_token']}"}

    admin_headers = auth(login)
    created = client.post(BASE + "/clients", headers=admin_headers, json={
        "name": "  Client Example  ", "email": "client@example.com", "phone": "5550100", "status": "prospective",
        "preferred_language": "Marathi", "relationship_owner": admin_id, "intake_stage": "consultation",
        "conflict_status": "cleared", "consultation_at": "2026-11-14T15:30:00+05:30",
        "engagement_scope": "Review documents",
        "address": "Flat 402, Shivajinagar Residency, FC Road",
        "city": "Pune",
        "state": "Maharashtra",
        "pincode": "411005",
        "client_type": "individual",
        "pan_number": "ABCDE1234F",
        "aadhaar_number": "9876 5432 1098",
        "gstin": "27AAAFK1234E1Z9",
        "emergency_contact": "Sunil Deshmukh (Father) - +91 98220 99887",
        "notes": "Intake notes for bail and civil matter.",
    })
    assert created.status_code == 201, created.text
    record = created.json()
    url = BASE + "/clients/" + record["id"]
    assert record["name"] == "Client Example"
    assert record["address"] == "Flat 402, Shivajinagar Residency, FC Road"
    assert record["city"] == "Pune"
    assert record["state"] == "Maharashtra"
    assert record["pincode"] == "411005"
    assert record["client_type"] == "individual"
    assert record["pan_number"] == "ABCDE1234F"
    assert record["aadhaar_number"] == "9876 5432 1098"
    assert record["gstin"] == "27AAAFK1234E1Z9"
    assert record["emergency_contact"] == "Sunil Deshmukh (Father) - +91 98220 99887"
    assert record["notes"] == "Intake notes for bail and civil matter."
    assert record["onboarding"]["relationship_owner"] == admin_id
    assert record["onboarding"]["consultation_at"] == "2026-11-14T10:00:00Z"
    assert client.patch(url, headers=admin_headers, json={"name": None}).status_code == 422
    updated = client.patch(url, headers=admin_headers, json={
        "phone": None,
        "intake_stage": "engaged",
        "address": "Updated Street 10",
        "city": "Haveli",
        "pan_number": "XYZAB9999M"
    })
    assert updated.status_code == 200, updated.text
    assert updated.json()["address"] == "Updated Street 10"
    assert updated.json()["city"] == "Haveli"
    assert updated.json()["pan_number"] == "XYZAB9999M"
    listed = client.get(BASE + "/clients", headers=admin_headers).json()
    assert listed[0]["phone"] is None
    assert listed[0]["address"] == "Updated Street 10"
    assert listed[0]["pan_number"] == "XYZAB9999M"
    assert listed[0]["onboarding"]["engagement_scope"] == "Review documents"
    assert listed[0]["onboarding"]["intake_stage"] == "engaged"

    invite = client.post(BASE + "/auth/team", headers=admin_headers,
                         json={"email": "member@example.com", "full_name": "Test Member"}).json()
    activated = client.post(BASE + "/auth/activate", json={"token": invite["token"], "password": "member-test-password"})
    member_headers = auth(activated)
    assert client.get(url, headers=member_headers).status_code == 200
    assert client.post(BASE + "/clients", headers=member_headers, json={"name": "Forbidden"}).status_code == 403
    assert client.patch(url, headers=member_headers, json={"name": "Forbidden"}).status_code == 403
    assert client.delete(url, headers=member_headers).status_code == 403
    assert client.get(url).status_code == 401

    matter = client.post(BASE + "/matters", headers=admin_headers, json={
        "client_id": record["id"],
        "title": "Linked matter",
        "practice_area": "Civil litigation",
        "restricted": True,
        "next_date": "2026-11-15T11:30:00+05:30",
        "case_type": "Special Civil Suit (Declaration & Injunction)",
        "current_stage": "Written statement",
        "court_forum": "Civil Judge Senior Division, Pune",
        "opponent_name": "Suresh Kulkarni",
        "case_number": "SCS/412/2026",
        "case_details": '{"claimValuation":"2500000","injunctionStatus":"Application Under Hearing"}',
    })
    assert matter.status_code == 201, matter.text
    saved_matter = matter.json()
    assert saved_matter["case_type"] == "Special Civil Suit (Declaration & Injunction)"
    assert saved_matter["current_stage"] == "Written statement"
    assert saved_matter["court_forum"] == "Civil Judge Senior Division, Pune"
    assert saved_matter["opponent_name"] == "Suresh Kulkarni"
    assert saved_matter["case_number"] == "SCS/412/2026"
    assert "claimValuation" in saved_matter["case_details"]
    matter_url = BASE + "/matters/" + saved_matter["id"]
    assert client.get(matter_url, headers=admin_headers).json()["next_date"] == "2026-11-15T06:00:00Z"
    assert client.get(matter_url, headers=member_headers).status_code == 404
    assert not client.get(BASE + "/matters", headers=member_headers).json()
    assert client.patch(matter_url, headers=admin_headers, json={"restricted": False}).status_code == 200
    stage_patch = client.patch(matter_url, headers=admin_headers, json={"current_stage": "Interlocutory Applications"})
    assert stage_patch.status_code == 200
    assert stage_patch.json()["current_stage"] == "Interlocutory Applications"
    assert client.get(matter_url, headers=member_headers).status_code == 200
    assert client.patch(matter_url, headers=member_headers, json={"title": "Denied write"}).status_code == 403
    assert client.patch(matter_url, headers=admin_headers, json={"title": None}).status_code == 422
    assert client.delete(url, headers=admin_headers).status_code == 409
    venue = client.post(BASE + "/venues", headers=admin_headers, json={
        "title": "District Court", "venue_type": "court", "location": "Pune",
    })
    assert venue.status_code == 201, venue.text
    venue_url = BASE + "/venues/" + venue.json()["id"]
    assert client.get(venue_url, headers=member_headers).status_code == 200
    assert client.patch(venue_url, headers=member_headers, json={"location": "Denied"}).status_code == 403
    assert client.patch(venue_url, headers=admin_headers, json={"location": "Shivajinagar"}).status_code == 200
    assert client.get(BASE + "/venues/" + other_venue_id, headers=admin_headers).status_code == 404
    assert client.patch(venue_url, headers=admin_headers, json={"status": "archived"}).json()["status"] == "archived"
    assert client.patch(venue_url, headers=admin_headers, json={"status": "active"}).status_code == 200
    extra = client.post(BASE + "/clients", headers=admin_headers, json={"name": "Additional Client"}).json()
    case = client.post(BASE + "/proceedings", headers=admin_headers, json={
        "title": "Civil Case Example", "matter_id": matter.json()["id"], "venue_id": venue.json()["id"],
        "additional_client_ids": [record["id"], extra["id"], extra["id"]], "short_name": "Civil Case",
    })
    assert case.status_code == 201, case.text
    saved_case = case.json()
    case_url = BASE + "/proceedings/" + saved_case["id"]
    assert saved_case["forum"] == "District Court"
    assert saved_case["details"]["venue_id"] == venue.json()["id"]
    assert saved_case["additional_client_ids"] == [extra["id"]]
    assert client.patch(case_url, headers=admin_headers, json={"venue_id": other_venue_id}).status_code == 422
    assert client.patch(case_url, headers=admin_headers, json={"additional_client_ids": [other_client_id]}).status_code == 422
    assert client.delete(BASE + "/clients/" + extra["id"], headers=admin_headers).status_code == 409
    assert client.patch(case_url, headers=member_headers, json={"reference": "Denied"}).status_code == 403
    assert client.get(case_url, headers=member_headers).status_code == 200
    assert client.patch(matter_url, headers=admin_headers, json={"restricted": True}).status_code == 200
    assert client.get(case_url, headers=member_headers).status_code == 404
    assert client.get(BASE + "/proceedings", headers=member_headers).json() == []
    assert client.patch(case_url, headers=admin_headers, json={"reference": "RCS 1/2026", "additional_client_ids": []}).status_code == 200
    assert client.get(case_url, headers=admin_headers).json()["reference"] == "RCS 1/2026"
    assert client.delete(BASE + "/clients/" + extra["id"], headers=admin_headers).status_code == 204
    assert client.delete(matter_url, headers=admin_headers).status_code == 409
    event = client.post(BASE + "/calendar", headers=admin_headers, json={
        "proceeding_id": saved_case["id"], "title": "Case hearing", "kind": "hearing",
        "starts_at": "2026-11-15T11:30:00+05:30", "ends_at": "2026-11-15T12:00:00+05:30",
    })
    assert event.status_code == 201, event.text
    assert client.delete(case_url, headers=admin_headers).status_code == 409
    event_url = BASE + "/calendar/" + event.json()["id"]
    assert client.patch(event_url, headers=admin_headers, json={"proceeding_id": None, "matter_id": None, "kind": "office_visit"}).status_code == 200
    assert client.delete(case_url, headers=admin_headers).status_code == 204
    assert client.delete(matter_url, headers=admin_headers).status_code == 204
    assert client.delete(url, headers=admin_headers).status_code == 204
    assert client.get(url, headers=admin_headers).status_code == 404
