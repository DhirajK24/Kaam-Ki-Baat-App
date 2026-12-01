"""Session security, role authorization, CSRF/origin validation, and rate limiting."""

import base64
from collections import defaultdict, deque
import hashlib
import hmac
import json
import time
from typing import Deque, Dict, Optional, Tuple
from urllib.parse import urlparse

from fastapi import Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import User


def _b64encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64decode(val: str) -> bytes:
    padding = "=" * (-len(val) % 4)
    return base64.urlsafe_b64decode(val + padding)


def sign_session_token(user_id: int) -> str:
    settings = get_settings()
    payload = {
        "uid": user_id,
        "exp": int(time.time()) + settings.session_ttl_seconds,
    }
    body = _b64encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = hmac.new(
        settings.session_secret.encode("utf-8"),
        body.encode("ascii"),
        hashlib.sha256,
    ).digest()
    return f"{body}.{_b64encode(sig)}"


def verify_session_token(token: str) -> Optional[int]:
    if not token or "." not in token:
        return None
    settings = get_settings()
    try:
        body, sig_b64 = token.split(".", 1)
        expected_sig = hmac.new(
            settings.session_secret.encode("utf-8"),
            body.encode("ascii"),
            hashlib.sha256,
        ).digest()
        provided_sig = _b64decode(sig_b64)
        if not hmac.compare_digest(expected_sig, provided_sig):
            return None
        payload = json.loads(_b64decode(body).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return int(payload["uid"])
    except Exception:
        return None


def set_session_cookie(response: Response, user_id: int) -> None:
    settings = get_settings()
    token = sign_session_token(user_id)
    response.set_cookie(
        key=settings.session_cookie_name,
        value=token,
        max_age=settings.session_ttl_seconds,
        httponly=True,
        samesite="lax",
        secure=False,  # Works on http://localhost:3000 in prototype/demo mode
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(key=settings.session_cookie_name, path="/")


def get_optional_user(
    request: Request,
    db: Session = Depends(get_db),
) -> Optional[User]:
    settings = get_settings()
    token = request.cookies.get(settings.session_cookie_name)
    if not token:
        return None
    user_id = verify_session_token(token)
    if not user_id:
        return None
    return db.get(User, user_id)


def get_current_user(
    user: Optional[User] = Depends(get_optional_user),
) -> User:
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Active demo session required. Please select a language and role to continue.",
        )
    return user


def require_worker(user: User = Depends(get_current_user)) -> User:
    if user.role != "worker":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This action is available only in Worker mode.",
        )
    return user


def require_employer(user: User = Depends(get_current_user)) -> User:
    if user.role != "employer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This action is available only in Employer mode.",
        )
    return user


def enforce_same_origin(request: Request) -> None:
    """Validate Origin/Referer on mutating requests to mitigate CSRF."""
    if request.method not in ("POST", "PATCH", "PUT", "DELETE"):
        return
    origin = request.headers.get("origin") or request.headers.get("referer")
    if not origin:
        return
    parsed = urlparse(origin)
    origin_base = f"{parsed.scheme}://{parsed.netloc}".lower()
    host_header = (request.headers.get("host") or "").lower()
    if host_header and parsed.netloc.lower() == host_header:
        return
    allowed = [o.lower() for o in get_settings().get_allowed_origins()]
    if origin_base not in allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cross-origin request blocked.",
        )


class SlidingWindowRateLimiter:
    """Lightweight in-memory rate limiter for prototype protection."""

    def __init__(self) -> None:
        self._hits: Dict[Tuple[str, str], Deque[float]] = defaultdict(deque)

    def check(self, request: Request, bucket: str, limit: int = 60, window_seconds: int = 60) -> None:
        if get_settings().app_env == "test":
            return
        client_ip = request.client.host if request.client else "unknown"
        key = (client_ip, bucket)
        now = time.monotonic()
        q = self._hits[key]
        while q and now - q[0] > window_seconds:
            q.popleft()
        if len(q) >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please wait a moment and try again.",
            )
        q.append(now)


rate_limiter = SlidingWindowRateLimiter()
