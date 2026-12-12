from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete

from app.core.config import get_settings
from app.deps import workspace_context
from app.models import PushDelivery, PushDevice
from app.work_links import lock_workspace

router = APIRouter(prefix="/push", tags=["push"])


class Installation(BaseModel):
    installation_id: str = Field(min_length=20, max_length=128, pattern=r"^[A-Za-z0-9_-]+$")


def remove_installation(db, installation_id):
    db.execute(delete(PushDelivery).where(PushDelivery.installation_id == installation_id))
    db.execute(delete(PushDevice).where(PushDevice.installation_id == installation_id))


@router.get("/status")
def push_status(context=Depends(workspace_context)):
    settings = get_settings()
    return {"enabled": bool(settings.fcm_project_id and settings.fcm_web_origin.startswith("https://"))}


@router.put("/device", status_code=204)
def register_device(payload: Installation, context=Depends(workspace_context)):
    user, workspace_id, db = context
    if not push_status(context)["enabled"]:
        raise HTTPException(503, "Browser notifications are not configured.")
    lock_workspace(db, workspace_id)
    device = db.get(PushDevice, payload.installation_id)
    if device and device.user_id != user.id:
        remove_installation(db, payload.installation_id)
        device = None
    if device is None:
        db.add(PushDevice(installation_id=payload.installation_id, user_id=user.id, workspace_id=workspace_id))
    db.commit()


@router.post("/device/remove", status_code=204)
def unregister_device(payload: Installation, context=Depends(workspace_context)):
    user, workspace_id, db = context
    lock_workspace(db, workspace_id)
    device = db.get(PushDevice, payload.installation_id)
    if device and device.user_id == user.id:
        remove_installation(db, device.installation_id)
    db.commit()
