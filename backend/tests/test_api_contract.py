from app.core.security import hash_password, verify_password
from app.main import app


def test_password_hash_round_trip() -> None:
    encoded = hash_password("ChangeMe123!ChangeMe")
    assert verify_password("ChangeMe123!ChangeMe", encoded)
    assert not verify_password("wrong-password", encoded)


def test_core_routes_are_in_openapi() -> None:
    paths = app.openapi()["paths"]
    assert "/api/v1/auth/login" in paths
    assert "/api/v1/tasks/{task_id}/dependencies" in paths
    assert "/api/v1/calendar/{event_id}" in paths
    assert "/api/v1/documents/{document_id}/content" in paths
