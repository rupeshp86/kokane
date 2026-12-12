import base64
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

import jwt

from app.core.config import get_settings

PASSWORD_ITERATIONS = 600_000


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    derived = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, PASSWORD_ITERATIONS, dklen=32)
    return "pbkdf2_sha256${}${}${}".format(PASSWORD_ITERATIONS, base64.urlsafe_b64encode(salt).decode(), base64.urlsafe_b64encode(derived).decode())


def verify_password(password: str, encoded: str) -> bool:
    try:
        parts = encoded.split("$")
        scheme = parts[0]
        if scheme == "pbkdf2_sha256" and len(parts) == 4:
            iterations = int(parts[1])
            salt = base64.urlsafe_b64decode(parts[2].encode())
            expected = base64.urlsafe_b64decode(parts[3].encode())
            actual = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, iterations, dklen=len(expected))
            return hmac.compare_digest(actual, expected)
        if scheme != "scrypt" or len(parts) != 6 or not hasattr(hashlib, "scrypt"):
            return False
        _, n, r, p, salt_text, digest_text = parts
        salt = base64.urlsafe_b64decode(salt_text.encode())
        expected = base64.urlsafe_b64decode(digest_text.encode())
        actual = hashlib.scrypt(password.encode(), salt=salt, n=int(n), r=int(r), p=int(p), dklen=len(expected))
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def create_access_token(user_id: UUID, session_id: UUID) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload = {"sub": str(user_id), "sid": str(session_id), "iat": now, "exp": now + timedelta(minutes=settings.jwt_access_minutes), "typ": "access"}
    return jwt.encode(payload, settings.jwt_secret_key, algorithm="HS256")


def decode_access_token(token: str) -> dict[str, str]:
    settings = get_settings()
    return jwt.decode(token, settings.jwt_secret_key, algorithms=["HS256"], options={"require": ["sub", "sid", "exp"]})


def new_refresh_token() -> str:
    return secrets.token_urlsafe(48)


def hash_refresh_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()
