from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password, hash_refresh_token
from app.db import Base, get_db
from app.main import app
from app.models import TeamInvitation, User, UserRole, Workspace, WorkspaceMembership

AUTH = "/api/v1/auth"
PASSWORD = "strong-test-password"


def test_invite_only_access(tmp_path, monkeypatch):
    monkeypatch.setattr(get_settings(), "admin_email", "admin@example.com")
    monkeypatch.setattr(get_settings(), "jwt_secret_key", "test-key-for-invite-only-authentication")
    engine = create_engine(f"sqlite:///{tmp_path / 'invitations.db'}", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)

    def sessions():
        with Session(engine) as db:
            yield db

    with Session(engine) as db:
        workspace = Workspace(name="Test workspace", slug="test")
        db.add(workspace)
        db.flush()
        for email in ("admin@example.com", "other@example.com"):
            user = User(email=email, full_name="Test Advocate", role=UserRole.MANAGING_ADVOCATE,
                        password_hash=hash_password(PASSWORD))
            db.add(user)
            db.flush()
            db.add(WorkspaceMembership(workspace_id=workspace.id, user_id=user.id, role=user.role))
        db.commit()

    monkeypatch.setitem(app.dependency_overrides, get_db, sessions)
    client = TestClient(app)

    def login(email):
        return client.post(f"{AUTH}/login", json={"email": email, "password": PASSWORD})

    def activate(token):
        return client.post(f"{AUTH}/activate", json={"token": token, "password": PASSWORD})

    def authorization(response):
        return {"Authorization": f"Bearer {response.json()['access_token']}"}

    assert client.post(f"{AUTH}/register").status_code == 403
    assert login("other@example.com").status_code == 401
    admin = authorization(login("ADMIN@example.com"))
    payload = {"email": "Associate@example.com", "full_name": "Test Associate"}
    invite = client.post(f"{AUTH}/team", headers=admin, json=payload)
    assert invite.status_code == 201
    assert client.post(f"{AUTH}/team", headers=admin, json=payload).status_code == 409
    assert login("associate@example.com").status_code == 401

    initial = invite.json()
    member_id = initial["member"]["id"]
    member_url = f"{AUTH}/team/{member_id}"
    renewed = client.post(f"{member_url}/invitation", headers=admin).json()
    assert activate(initial["token"]).status_code == 400
    activated = activate(renewed["token"])
    assert activated.status_code == 200
    assert activate(renewed["token"]).status_code == 400
    member = authorization(activated)
    assert client.get(f"{AUTH}/team", headers=member).status_code == 403
    assert client.get(f"{AUTH}/me", headers=member).status_code == 200
    assert login("associate@example.com").status_code == 200

    assert client.patch(member_url, headers=admin, json={"enabled": False}).status_code == 200
    assert login("associate@example.com").status_code == 401
    assert client.get(f"{AUTH}/me", headers=member).status_code == 401
    assert client.post(f"{AUTH}/refresh").status_code == 401
    assert client.patch(member_url, headers=admin, json={"enabled": True}).status_code == 200
    assert login("associate@example.com").status_code == 200
    assert client.get(f"{AUTH}/me", headers=member).status_code == 401

    # Security check: Managing Advocate role immutability & protection
    admin_id = client.get(f"{AUTH}/me", headers=admin).json()["id"]
    assert client.patch(f"{AUTH}/team/{admin_id}", headers=admin, json={"enabled": True, "role": "associate"}).status_code == 400
    assert client.patch(f"{AUTH}/team/{admin_id}", headers=admin, json={"enabled": False}).status_code == 400
    assert client.patch(member_url, headers=admin, json={"enabled": True, "role": "managing_advocate"}).status_code == 400
    assert client.post(f"{AUTH}/team", headers=admin, json={"email": "newadmin@example.com", "full_name": "New Admin", "role": "managing_advocate"}).status_code == 400

    expired = client.post(f"{AUTH}/team", headers=admin,
        json={"full_name": "Expired invite", "email": "expired@example.com"}).json()["token"]
    with Session(engine) as db:
        pending = db.scalar(select(TeamInvitation).where(TeamInvitation.token_hash == hash_refresh_token(expired)))
        pending.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
        db.commit()
    assert activate(expired).status_code == 400
