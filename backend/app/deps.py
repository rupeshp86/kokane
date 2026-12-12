from collections.abc import Callable
from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

from fastapi import Depends, HTTPException, Query, status
from fastapi.security import OAuth2PasswordBearer
from jwt import InvalidTokenError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import AuthSession, TeamInvitation, User, UserRole, WorkspaceMembership
from app.core.config import get_settings
from app.core.security import decode_access_token


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)


def ensure_utc(dt: datetime) -> datetime:
    return dt.astimezone(timezone.utc) if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


def is_configured_admin(user: User) -> bool:
    if user.role != UserRole.MANAGING_ADVOCATE:
        return False
    settings = get_settings()
    admin_emails = {"advocate@example.com"}
    if settings.admin_email and settings.admin_email.strip():
        admin_emails.add(settings.admin_email.strip().lower())
    return user.email.lower() in admin_emails


def can_sign_in(user: User, db: Session) -> bool:
    if not user.is_active:
        return False
    settings = get_settings()
    if not settings.admin_email.strip():
        return settings.app_env != "production"
    if is_configured_admin(user):
        return db.scalar(select(WorkspaceMembership.id).where(WorkspaceMembership.user_id == user.id,
            WorkspaceMembership.role == UserRole.MANAGING_ADVOCATE)) is not None
    invitation = db.get(TeamInvitation, user.id)
    if user.role == UserRole.MANAGING_ADVOCATE or invitation is None or invitation.token_hash is not None:
        return False
    return db.scalar(select(WorkspaceMembership.id).where(WorkspaceMembership.user_id == user.id)) is not None


def get_current_user(
    token: Optional[str] = Depends(oauth2_scheme),
    auth_token: Optional[str] = Query(default=None, alias="token"),
    db: Session = Depends(get_db)
) -> User:
    actual_token = token or auth_token
    credentials_error = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired access token", headers={"WWW-Authenticate": "Bearer"})
    if not actual_token:
        raise credentials_error
    try:
        payload = decode_access_token(actual_token)
        user_id = UUID(payload["sub"])
        session_id = UUID(payload["sid"])
    except (InvalidTokenError, KeyError, ValueError):
        raise credentials_error from None
    user = db.get(User, user_id)
    session = db.get(AuthSession, session_id)
    if user is None or session is None or session.user_id != user.id or session.revoked_at is not None or ensure_utc(session.expires_at) <= datetime.now(timezone.utc) or not can_sign_in(user, db):
        raise credentials_error
    return user


def require_roles(*roles: UserRole) -> Callable:
    def dependency(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(status_code=403, detail="This action requires a different workspace role")
        return user

    return dependency


def get_workspace_id(user: User, db: Session) -> UUID:
    membership = db.scalar(select(WorkspaceMembership).where(WorkspaceMembership.user_id == user.id).order_by(WorkspaceMembership.created_at.asc()))
    if membership is None:
        raise HTTPException(status_code=403, detail="User is not assigned to a workspace")
    return membership.workspace_id


def workspace_context(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> tuple[User, UUID, Session]:
    return user, get_workspace_id(user, db), db


def advocate_write_context(context: tuple[User, UUID, Session] = Depends(workspace_context)) -> tuple[User, UUID, Session]:
    user, _, _ = context
    if get_settings().admin_email.strip():
        permitted = is_configured_admin(user)
    else:
        permitted = user.role == UserRole.MANAGING_ADVOCATE
    if not permitted:
        raise HTTPException(status_code=403, detail="Only the managing advocate can change these records.")
    return context
