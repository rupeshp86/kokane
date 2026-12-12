"""Deliver due task and event reminders through FCM. Run once per minute."""
import json
import logging
from datetime import datetime, timedelta, timezone
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from sqlalchemy import delete, func, select

from app.core.config import get_settings
from app.db import SessionLocal
from app.deps import can_sign_in
from app.models import CalendarEvent, CalendarEventStatus, Matter, Proceeding, PushDelivery, PushDevice, Task, TaskReminder, TaskStatus, User, UserRole, WorkspaceMembership
from app.routers.push import remove_installation
from app.services import as_utc
from app.work_links import lock_workspace

log = logging.getLogger("advotime.reminders")
SCOPE = "https://www.googleapis.com/auth/firebase.messaging"


def due_reminders(db, device, user, now):
    matters = select(Matter.id).where(Matter.workspace_id == device.workspace_id, Matter.restricted.is_(True))

    def allowed(matter_id):
        return matter_id.is_(None) | matter_id.not_in(matters)

    tasks = select(TaskReminder, Task).join(Task).where(
        Task.workspace_id == device.workspace_id, Task.owner_id == device.user_id, Task.status != TaskStatus.COMPLETED,
        TaskReminder.channel == "in_app", TaskReminder.completed_at.is_(None),
        TaskReminder.remind_at <= now, TaskReminder.remind_at >= now - timedelta(hours=24),
    )
    events = select(CalendarEvent).outerjoin(Proceeding, Proceeding.id == CalendarEvent.proceeding_id).where(
        CalendarEvent.workspace_id == device.workspace_id, CalendarEvent.owner_id == device.user_id,
        CalendarEvent.status != CalendarEventStatus.AWAITED, CalendarEvent.reminder_minutes.is_not(None),
        CalendarEvent.starts_at >= now, CalendarEvent.starts_at <= now + timedelta(days=7),
    )
    if user.role != UserRole.MANAGING_ADVOCATE:
        tasks = tasks.where(allowed(Task.matter_id))
        events = events.where(allowed(func.coalesce(CalendarEvent.matter_id, Proceeding.matter_id)))
    for reminder, _ in db.execute(tasks):
        yield f"task:{reminder.id}", "Tasks"
    for event in db.scalars(events):
        start = as_utc(event.starts_at)
        if start - timedelta(minutes=event.reminder_minutes) <= now:
            yield f"event:{event.id}:{start.isoformat()}:{event.reminder_minutes}", "Calendar"


def dispatch(db, send, now):
    sent = failed = 0
    devices = db.execute(select(PushDevice.installation_id, PushDevice.workspace_id)).all()
    for installation_id, workspace_id in devices:
        lock_workspace(db, workspace_id)
        device = db.get(PushDevice, installation_id)
        if device is None:
            db.rollback()
            continue
        user = db.get(User, device.user_id)
        member = db.scalar(select(WorkspaceMembership.id).where(
            WorkspaceMembership.workspace_id == workspace_id, WorkspaceMembership.user_id == device.user_id,
        ))
        if user is None or member is None or not can_sign_in(user, db):
            remove_installation(db, installation_id)
            db.commit()
            continue
        for key, destination in due_reminders(db, device, user, now):
            if db.get(PushDelivery, (installation_id, key)) is not None:
                continue
            try:
                if not send(installation_id, key, destination):
                    remove_installation(db, installation_id)
                    break
            except Exception:
                failed += 1
                log.warning("A reminder delivery failed and can be retried.")
                continue
            db.add(PushDelivery(installation_id=installation_id, reminder_key=key, sent_at=now))
            db.flush()
            sent += 1
        db.commit()
    db.execute(delete(PushDelivery).where(PushDelivery.sent_at < now - timedelta(days=8)))
    db.commit()
    return sent, failed


def fcm_sender():
    # Import production credentials only when the scheduled worker runs.
    import google.auth
    from google.auth.transport.requests import Request as GoogleRequest

    settings = get_settings()
    origin = settings.fcm_web_origin.rstrip("/")
    project = settings.fcm_project_id
    if not project or not origin.startswith("https://"):
        raise RuntimeError("Configure FCM_PROJECT_ID and the HTTPS FCM_WEB_ORIGIN.")
    if settings.google_application_credentials:
        credentials, _ = google.auth.load_credentials_from_file(settings.google_application_credentials, scopes=[SCOPE])
    else:
        credentials, _ = google.auth.default(scopes=[SCOPE])
    endpoint = f"https://fcm.googleapis.com/v1/projects/{project}/messages:send"

    def send(installation_id, key, destination):
        if not credentials.valid:
            credentials.refresh(GoogleRequest())
        message = {"fid": installation_id, "data": {"title": "AdvoTime", "body": "You have a reminder.",
                   "link": origin + "/#" + destination, "tag": key}, "webpush": {"headers": {"TTL": "300"}}}
        request = Request(endpoint, method="POST", data=json.dumps({"message": message}).encode(),
                          headers={"Authorization": f"Bearer {credentials.token}", "Content-Type": "application/json"})
        try:
            with urlopen(request, timeout=10):
                return True
        except HTTPError as error:
            details = json.loads(error.read()).get("error", {}).get("details", [])
            if any(item.get("errorCode") == "UNREGISTERED" for item in details):
                return False
            raise

    return send


def main():
    logging.basicConfig(level=logging.INFO)
    with SessionLocal() as db:
        sent, failed = dispatch(db, fcm_sender(), datetime.now(timezone.utc))
    log.info("Reminders sent=%s failed=%s", sent, failed)
    return bool(failed)


if __name__ == "__main__":
    raise SystemExit(int(main()))
