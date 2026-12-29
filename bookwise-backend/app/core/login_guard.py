"""Slows down password guessing: a few wrong passwords, then a wait.

Counted per account (not per network address, which a caller can fake) and in memory. The API
runs as one process; a restart clears the counts, and an ongoing attack keeps it from sleeping.
"""
from __future__ import annotations

import math
import threading
import time

from fastapi import HTTPException, status

MAX_ATTEMPTS = 8
WINDOW_SECONDS = 15 * 60
_PRUNE_ABOVE = 5000

_attempts: dict[str, list[float]] = {}
_lock = threading.Lock()


def start_attempt(key: str, *, limit: int = MAX_ATTEMPTS, problem: str = "Too many wrong passwords.") -> None:
    """Count an attempt before checking its password, so parallel guesses cannot slip past."""
    now = time.monotonic()
    with _lock:
        if len(_attempts) > _PRUNE_ABOVE:
            for old in [k for k, times in _attempts.items() if now - times[-1] >= WINDOW_SECONDS]:
                del _attempts[old]
        recent = [moment for moment in _attempts.get(key, []) if now - moment < WINDOW_SECONDS]
        if len(recent) >= limit:
            wait = max(1, math.ceil(recent[0] + WINDOW_SECONDS - now))
            minutes = math.ceil(wait / 60)
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"{problem} Try again in {minutes} minute{'' if minutes == 1 else 's'}.",
                headers={"Retry-After": str(wait)},
            )
        _attempts[key] = [*recent, now]


def clear_attempts(key: str) -> None:
    """The password was right: forget earlier mistakes."""
    with _lock:
        _attempts.pop(key, None)


def reset() -> None:
    with _lock:
        _attempts.clear()
