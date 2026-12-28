import time
from threading import Lock

MAX_ATTEMPTS = 10
WINDOW_SECONDS = 15 * 60


class LoginThrottle:
    """Limit login attempts per email within a time window.

    Counts live in memory, so they reset on restart and are not shared between
    server processes. Move them to the database or Redis before running several.
    """

    def __init__(self):
        self._attempts: dict[str, list[float]] = {}
        self._lock = Lock()

    def start_attempt(self, email: str) -> int:
        """Record an attempt. Return the seconds to wait, or 0 if it may go ahead.

        Recording before the password is checked stops parallel requests from
        slipping past the limit.
        """
        now = time.monotonic()
        with self._lock:
            self._forget_expired(now)
            attempts = self._attempts.setdefault(email, [])
            if len(attempts) >= MAX_ATTEMPTS:
                return int(attempts[0] + WINDOW_SECONDS - now) + 1
            attempts.append(now)
            return 0

    def clear(self, email: str) -> None:
        with self._lock:
            self._attempts.pop(email, None)

    def reset(self) -> None:
        with self._lock:
            self._attempts.clear()

    def _forget_expired(self, now: float) -> None:
        cutoff = now - WINDOW_SECONDS
        self._attempts = {
            email: recent
            for email, attempts in self._attempts.items()
            if (recent := [attempt for attempt in attempts if attempt > cutoff])
        }


login_throttle = LoginThrottle()
