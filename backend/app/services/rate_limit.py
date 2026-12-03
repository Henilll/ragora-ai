"""Sliding-window rate limiter with an optional shared Upstash Redis ceiling.

Issue #13 fixed two gaps here:

1. Client IP was spoofable. `_client_ip` used to trust the first entry of a
   client-supplied `x-forwarded-for` header, so any caller could rotate that
   header and get a fresh IP bucket. It now trusts only `x-real-ip`, which
   Vercel's edge sets to the true client IP, and otherwise falls back to the
   socket peer (`request.client.host`). `x-forwarded-for` is never read.

2. Buckets were per-process. The in-memory sliding window still runs, but
   when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set, every
   check also increments a shared fixed-window counter in Upstash Redis, so
   the same limit holds across cold instances. Without those vars the
   in-memory window is the only enforcement (local fallback). A Redis error
   fails open to the in-memory window only: a Redis outage must not take the
   API down, and the per-instance window still limits.

No new dependency: the Redis path uses httpx, already required. The check
stays synchronous so no route call site changes; the Redis round trip is a
few ms next to the LLM work these endpoints do.

Usage in routes:
    check_rate_limit(request, key="widget-chat", scope=widget_id, limit=300, window_seconds=60)
    check_rate_limit(request, key="auth", scope=client_ip, limit=10, window_seconds=60)

Raises HTTPException 429 with a Retry-After header. The key is never a
secret, only an IP, widget id, or workspace slug.
"""
import logging
import os
import time
from collections import deque

import httpx
from fastapi import HTTPException, Request

logger = logging.getLogger(__name__)

_windows: dict[str, deque[float]] = {}
_redis_client: httpx.Client | None = None


def _client_ip(request: Request) -> str:
    # Issue #13: never trust x-forwarded-for - any caller can set it and
    # rotate it to get a fresh bucket. Vercel's edge sets x-real-ip to the
    # true client IP; otherwise use the socket peer.
    real_ip = (request.headers.get("x-real-ip") or "").strip()
    if real_ip:
        return real_ip
    if request.client:
        return request.client.host or "unknown"
    return "unknown"


def _redis_config() -> tuple[str, str] | None:
    url = os.environ.get("UPSTASH_REDIS_REST_URL", "").rstrip("/")
    token = os.environ.get("UPSTASH_REDIS_REST_TOKEN", "")
    return (url, token) if url and token else None


def _get_redis_client() -> httpx.Client | None:
    global _redis_client
    if _redis_client is None and _redis_config() is not None:
        _redis_client = httpx.Client(
            timeout=1.0,
            # Ignore proxy env vars: a malformed NO_PROXY entry (e.g. a
            # bracketed IPv6 address) makes httpx fail at client creation.
            trust_env=False,
        )
    return _redis_client


def _redis_allowed(bucket_key: str, limit: int, window_seconds: int) -> bool:
    """Shared fixed-window counter via Upstash REST. True means allowed.

    Fail-open: with no Redis configured, or on any Redis error, returns True
    and the in-memory sliding window decides alone.
    """
    cfg = _redis_config()
    client = _get_redis_client()
    if cfg is None or client is None:
        return True
    url, token = cfg
    headers = {"Authorization": f"Bearer {token}"}
    now = time.time()
    window_id = int(now // window_seconds)
    key = f"rl:{bucket_key}:{window_id}"
    try:
        resp = client.post(f"{url}/incr/{key}", headers=headers)
        resp.raise_for_status()
        count = int(resp.json()["result"])
        if count == 1:
            client.post(f"{url}/expire/{key}/{window_seconds}", headers=headers)
    except Exception as exc:  # noqa: BLE001 - any Redis failure fails open
        logger.warning("rate-limit redis unavailable, in-memory only: %s", exc)
        return True
    return count <= limit


def check_rate_limit(
    request: Request,
    key: str,
    scope: str,
    limit: int,
    window_seconds: int = 60,
) -> None:
    if not _redis_allowed(f"{key}:{scope}", limit, window_seconds):
        now = time.time()
        retry_after = int((int(now // window_seconds) + 1) * window_seconds - now) + 1
        raise HTTPException(
            status_code=429,
            detail="Too many requests. Please wait a moment and try again.",
            headers={"Retry-After": str(retry_after)},
        )
    now = time.monotonic()
    bucket_key = f"{key}:{scope}"
    window = _windows.setdefault(bucket_key, deque())
    while window and window[0] <= now - window_seconds:
        window.popleft()
    if len(window) >= limit:
        retry_after = int(window[0] + window_seconds - now) + 1
        raise HTTPException(
            status_code=429,
            detail="Too many requests. Please wait a moment and try again.",
            headers={"Retry-After": str(retry_after)},
        )
    window.append(now)
    # Prevent unbounded growth from many distinct scopes (for example, many
    # visitor ids). Keep the most recent buckets only.
    if len(_windows) > 10000:
        oldest = sorted(_windows, key=lambda k: _windows[k][0] if _windows[k] else 0)[:1000]
        for k in oldest:
            _windows.pop(k, None)


def rate_limit_ip(request: Request, key: str, limit: int, window_seconds: int = 60) -> None:
    check_rate_limit(request, key, _client_ip(request), limit, window_seconds)


def reset_rate_limits() -> None:
    """Only for tests. Never call from a request handler."""
    _windows.clear()
