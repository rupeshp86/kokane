from __future__ import annotations

import base64
import binascii
from datetime import datetime, timedelta, timezone
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import create_access_token, hash_password, hash_refresh_token, new_refresh_token, verify_password
from app.db import get_db
from app.deps import can_sign_in, ensure_utc, get_current_user, get_workspace_id, is_configured_admin
from app.models import AuthSession, PushDevice, TeamInvitation, User, UserPhoto, UserRole, Workspace, WorkspaceMembership
from app.routers.push import remove_installation
from app.schemas import AuthResponse, LoginRequest, Message, UserRead, WorkspaceRead
from app.services import audit
from app.work_links import lock_workspace


router = APIRouter(prefix="/auth", tags=["auth"])


class InviteMember(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=160)
    role: Optional[UserRole] = UserRole.ASSOCIATE


class ActivateMember(BaseModel):
    token: str = Field(min_length=32, max_length=128)
    password: str = Field(min_length=12, max_length=128)


class TeamMemberAccess(BaseModel):
    enabled: bool
    role: Optional[UserRole] = None


class TeamMemberRead(UserRead):
    pending: bool


class TeamInviteResponse(BaseModel):
    token: str
    member: TeamMemberRead


class DirectoryMember(BaseModel):
    id: UUID
    full_name: str
    role: UserRole


class PhotoPayload(BaseModel):
    photo: str = Field(max_length=350000)


PHOTO_PREFIX = "data:image/jpeg;base64,"


def team_admin(user: User = Depends(get_current_user)) -> User:
    if not is_configured_admin(user):
        raise HTTPException(status_code=403, detail="Only the configured admin can manage team sign-in.")
    return user


def team_member_read(user: User, invitation: Optional[TeamInvitation]) -> TeamMemberRead:
    is_pending = invitation.token_hash is not None if invitation else False
    return TeamMemberRead(**UserRead.model_validate(user).model_dump(), pending=is_pending)


@router.get("/directory", response_model=list[DirectoryMember])
def directory(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    workspace_id = get_workspace_id(user, db)
    members = db.scalars(select(User).join(WorkspaceMembership).where(
        WorkspaceMembership.workspace_id == workspace_id, User.is_active.is_(True)
    ).order_by(User.full_name))
    return [DirectoryMember(id=member.id, full_name=member.full_name, role=member.role)
        for member in members if can_sign_in(member, db)]


@router.get("/team", response_model=list[TeamMemberRead])
def list_team(admin: User = Depends(team_admin), db: Session = Depends(get_db)):
    workspace_id = get_workspace_id(admin, db)
    rows = db.execute(select(User, TeamInvitation)
        .join(WorkspaceMembership, WorkspaceMembership.user_id == User.id)
        .outerjoin(TeamInvitation, TeamInvitation.user_id == User.id)
        .where(WorkspaceMembership.workspace_id == workspace_id)
        .order_by(User.full_name))
    return [team_member_read(user, invitation) for user, invitation in rows]


@router.post("/team", response_model=TeamInviteResponse, status_code=201)
def invite_member(payload: InviteMember, response: Response, admin: User = Depends(team_admin), db: Session = Depends(get_db)):
    if payload.role == UserRole.MANAGING_ADVOCATE:
        raise HTTPException(
            status_code=400,
            detail="The Managing Advocate role cannot be assigned via invitation. It is configured exclusively in backend settings."
        )
    email = payload.email.lower()
    name = payload.full_name.strip()
    if len(name) < 2:
        raise HTTPException(status_code=422, detail="Enter a full name.")
    if db.scalar(select(User.id).where(func.lower(User.email) == email)):
        raise HTTPException(status_code=409, detail="This email already has an account.")
    workspace_id = get_workspace_id(admin, db)
    raw_token = new_refresh_token()
    assigned_role = payload.role or UserRole.ASSOCIATE
    user = User(email=email, full_name=name, password_hash="", role=assigned_role, is_active=True)
    try:
        db.add(user)
        db.flush()
        invitation = TeamInvitation(user_id=user.id, token_hash=hash_refresh_token(raw_token),
            expires_at=datetime.now(timezone.utc) + timedelta(days=7))
        db.add_all([invitation, WorkspaceMembership(workspace_id=workspace_id, user_id=user.id, role=assigned_role)])
        audit(db, workspace_id, admin.id, "team.invited", "user", user.id)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="This email already has an account.") from None
    response.headers["Cache-Control"] = "no-store"
    return TeamInviteResponse(token=raw_token, member=team_member_read(user, invitation))


@router.patch("/team/{user_id}", response_model=TeamMemberRead)
def set_member_access(user_id: UUID, payload: TeamMemberAccess, admin: User = Depends(team_admin), db: Session = Depends(get_db)):
    workspace_id = get_workspace_id(admin, db)
    lock_workspace(db, workspace_id)
    row = db.execute(select(User, TeamInvitation)
        .join(WorkspaceMembership, WorkspaceMembership.user_id == User.id)
        .outerjoin(TeamInvitation, TeamInvitation.user_id == User.id)
        .where(User.id == user_id, WorkspaceMembership.workspace_id == workspace_id)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Team member not found.")
    user, invitation = row

    settings = get_settings()
    is_primary_admin = (
        user.role == UserRole.MANAGING_ADVOCATE
        or is_configured_admin(user)
        or (bool(settings.admin_email.strip()) and user.email.lower() == settings.admin_email.strip().lower())
        or user.email.lower() == "advocate@example.com"
    )

    if is_primary_admin:
        if payload.role is not None and payload.role != UserRole.MANAGING_ADVOCATE:
            raise HTTPException(
                status_code=400,
                detail="The Managing Advocate (Firm Administrator) role is configured in backend settings and cannot be edited or demoted."
            )
        if not payload.enabled:
            raise HTTPException(
                status_code=400,
                detail="Cannot revoke access for the Managing Advocate / Firm Administrator."
            )

    if payload.role == UserRole.MANAGING_ADVOCATE and not is_primary_admin:
        raise HTTPException(
            status_code=400,
            detail="The Managing Advocate role cannot be assigned dynamically. It is configured exclusively in backend settings."
        )

    user.is_active = payload.enabled
    if payload.role is not None:
        user.role = payload.role
        db.execute(update(WorkspaceMembership).where(
            WorkspaceMembership.user_id == user_id,
            WorkspaceMembership.workspace_id == workspace_id
        ).values(role=payload.role))
    if not payload.enabled:
        db.execute(update(AuthSession).where(AuthSession.user_id == user_id, AuthSession.revoked_at.is_(None))
            .values(revoked_at=datetime.now(timezone.utc)))
        for device_id in list(db.scalars(select(PushDevice.installation_id).where(PushDevice.user_id == user.id))):
            remove_installation(db, device_id)
    audit(db, workspace_id, admin.id, "team.access_changed", "user", user.id, {"enabled": payload.enabled, "role": payload.role})
    db.commit()
    return team_member_read(user, invitation)


@router.post("/team/{user_id}/invitation", response_model=TeamInviteResponse)
def renew_invitation(user_id: UUID, response: Response, admin: User = Depends(team_admin), db: Session = Depends(get_db)):
    workspace_id = get_workspace_id(admin, db)
    row = db.execute(select(User, TeamInvitation)
        .join(WorkspaceMembership, WorkspaceMembership.user_id == User.id)
        .join(TeamInvitation, TeamInvitation.user_id == User.id)
        .where(User.id == user_id, WorkspaceMembership.workspace_id == workspace_id, User.is_active.is_(True))
        .with_for_update(of=User)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Enabled team member not found.")
    user, invitation = row
    token = new_refresh_token()
    renewed = db.execute(update(TeamInvitation)
        .where(TeamInvitation.user_id == user_id, TeamInvitation.token_hash.is_not(None))
        .values(token_hash=hash_refresh_token(token), expires_at=datetime.now(timezone.utc) + timedelta(days=7)))
    if renewed.rowcount != 1:
        raise HTTPException(status_code=409, detail="This member has already activated their account.")
    audit(db, workspace_id, admin.id, "team.invitation_renewed", "user", user.id)
    db.commit()
    response.headers["Cache-Control"] = "no-store"
    return TeamInviteResponse(token=token, member=team_member_read(user, invitation))


@router.post("/activate", response_model=AuthResponse)
def activate_member(payload: ActivateMember, response: Response, db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    token_hash = hash_refresh_token(payload.token)
    user = db.scalar(select(User).join(TeamInvitation)
        .where(TeamInvitation.token_hash == token_hash, TeamInvitation.expires_at > now, User.is_active.is_(True))
        .with_for_update(of=User))
    if user is None or not get_settings().admin_email.strip():
        raise HTTPException(status_code=400, detail="This invitation is invalid or expired.")
    claimed = db.execute(update(TeamInvitation).where(TeamInvitation.user_id == user.id, TeamInvitation.token_hash == token_hash,
        TeamInvitation.expires_at > now, TeamInvitation.user_id.in_(select(User.id).where(User.id == user.id, User.is_active.is_(True))))
        .values(token_hash=None))
    if claimed.rowcount != 1:
        raise HTTPException(status_code=400, detail="This invitation is invalid or expired.")
    user.password_hash = hash_password(payload.password)
    audit(db, get_workspace_id(user, db), user.id, "team.activated", "user", user.id)
    return issue_session(db, user, response)


def issue_session(db: Session, user: User, response: Response) -> AuthResponse:
    settings = get_settings()
    refresh = new_refresh_token()
    session = AuthSession(user_id=user.id, refresh_token_hash=hash_refresh_token(refresh), expires_at=datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_days))
    db.add(session)
    db.commit()
    db.refresh(session)
    response.headers["Cache-Control"] = "no-store"
    response.set_cookie("kokane_refresh", refresh, httponly=True, secure=settings.app_env == "production", samesite="lax", max_age=settings.refresh_token_days * 86400, path="/api/v1/auth")
    return AuthResponse(access_token=create_access_token(user.id, session.id), user=user)


@router.post("/register", status_code=status.HTTP_403_FORBIDDEN)
def register():
    raise HTTPException(status_code=403, detail="Ask your workspace admin for an invitation.")


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)) -> AuthResponse:
    settings = get_settings()
    if settings.app_env == "production" and not settings.admin_email.strip():
        raise HTTPException(status_code=503, detail="The workspace admin email has not been configured.")
    user = db.scalar(select(User).where(func.lower(User.email) == payload.email.lower()))
    if user is None or not can_sign_in(user, db) or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email or password is incorrect")
    return issue_session(db, user, response)


@router.post("/refresh", response_model=AuthResponse)
def refresh(request: Request, response: Response, db: Session = Depends(get_db)) -> AuthResponse:
    raw_token = request.cookies.get("kokane_refresh")
    if not raw_token:
        raise HTTPException(status_code=401, detail="Refresh session is missing")
    session = db.scalar(select(AuthSession).where(AuthSession.refresh_token_hash == hash_refresh_token(raw_token)))
    if session is None or session.revoked_at is not None or ensure_utc(session.expires_at) <= datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Refresh session is invalid or expired")
    user = db.get(User, session.user_id)
    if user is None or not can_sign_in(user, db):
        raise HTTPException(status_code=401, detail="Account is inactive")
    session.revoked_at = datetime.now(timezone.utc)
    db.commit()
    return issue_session(db, user, response)


@router.post("/logout", response_model=Message)
def logout(response: Response, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Message:
    # Revoke every active refresh session for the user. Access tokens expire quickly and are not stored server-side.
    sessions = db.scalars(select(AuthSession).where(AuthSession.user_id == user.id, AuthSession.revoked_at.is_(None))).all()
    now = datetime.now(timezone.utc)
    for session in sessions:
        session.revoked_at = now
    db.commit()
    response.delete_cookie("kokane_refresh", path="/api/v1/auth")
    return Message(message="Logged out")


@router.get("/me", response_model=UserRead)
def me(user: User = Depends(get_current_user)) -> User:
    return user


@router.get("/photo")
def read_photo(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    photo = db.get(UserPhoto, user.id)
    return {"photo": PHOTO_PREFIX + photo.jpeg_data if photo else None}


@router.put("/photo")
def save_photo(payload: PhotoPayload, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not payload.photo.startswith(PHOTO_PREFIX):
        raise HTTPException(422, "Choose a JPEG profile photo.")
    encoded = payload.photo[len(PHOTO_PREFIX):]
    try:
        image = base64.b64decode(encoded, validate=True)
    except (ValueError, binascii.Error):
        raise HTTPException(422, "This image could not be opened.") from None
    if len(image) > 256 * 1024 or not (image.startswith(b"\xff\xd8\xff") and image.endswith(b"\xff\xd9")):
        raise HTTPException(422, "Choose a valid JPEG profile photo under 256 KB.")
    lock_workspace(db, get_workspace_id(user, db))
    db.merge(UserPhoto(user_id=user.id, jpeg_data=encoded))
    db.commit()
    return {"photo": payload.photo}


@router.delete("/photo", status_code=204)
def remove_photo(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    lock_workspace(db, get_workspace_id(user, db))
    photo = db.get(UserPhoto, user.id)
    if photo:
        db.delete(photo)
        db.commit()


@router.get("/workspace", response_model=WorkspaceRead)
def workspace(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Workspace:
    workspace_id = get_workspace_id(user, db)
    workspace = db.get(Workspace, workspace_id)
    if workspace is None:
        raise HTTPException(status_code=404, detail="Workspace not found")
    return workspace
