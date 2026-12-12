import argparse
from getpass import getpass

from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy import func, select

from app.core.config import get_settings
from app.core.security import hash_password
from app.db import SessionLocal
from app.models import User, UserRole, Workspace, WorkspaceMembership


def provision_admin(email: str, name: str, password: str) -> bool:
    with SessionLocal.begin() as db:
        workspace = db.scalar(select(Workspace).where(Workspace.slug == "kokane-associates"))
        user = db.scalar(select(User).where(func.lower(User.email) == email))
        if user:
            membership = db.scalar(select(WorkspaceMembership).where(
                WorkspaceMembership.user_id == user.id,
                WorkspaceMembership.workspace_id == (workspace.id if workspace else None),
                WorkspaceMembership.role == UserRole.MANAGING_ADVOCATE,
            ))
            if not user.is_active or user.role != UserRole.MANAGING_ADVOCATE or membership is None:
                raise ValueError("That email already belongs to a different account.")
            return False
        if workspace is None:
            workspace = Workspace(name="Kokane Associates", slug="kokane-associates")
            db.add(workspace)
            db.flush()
        user = User(email=email, full_name=name, password_hash=hash_password(password),
                    role=UserRole.MANAGING_ADVOCATE, is_active=True)
        db.add(user)
        db.flush()
        db.add(WorkspaceMembership(workspace_id=workspace.id, user_id=user.id, role=UserRole.MANAGING_ADVOCATE))
        return True


def main() -> None:
    parser = argparse.ArgumentParser(description="Create the configured AdvoTime admin account.")
    parser.add_argument("--name", default="Mangesh Kokane")
    args = parser.parse_args()
    try:
        email = TypeAdapter(EmailStr).validate_python(get_settings().admin_email.strip()).lower()
    except ValidationError:
        parser.error("Set ADMIN_EMAIL to the managing advocate's email in the backend configuration.")
    name = args.name.strip()
    if not 2 <= len(name) <= 160:
        parser.error("Enter a name between 2 and 160 characters.")
    password = getpass("Admin password: ")
    if not 12 <= len(password) <= 128:
        parser.error("Use a password between 12 and 128 characters.")
    if password != getpass("Confirm password: "):
        parser.error("Passwords do not match.")
    try:
        created = provision_admin(email, name, password)
    except ValueError as exc:
        parser.error(str(exc))
    print("Admin account created." if created else "The configured admin already exists.")


if __name__ == "__main__":
    main()
