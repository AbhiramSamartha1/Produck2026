"""Single-process, per-client-IP request rate limiting."""

import asyncio
import math
import time
from collections import deque

from starlette.responses import JSONResponse


class RateLimitMiddleware:
    """Limit requests per client within a rolling time window."""

    def __init__(self, app, limit=60, window_seconds=60):
        if limit < 1 or window_seconds <= 0:
            raise ValueError("Invalid rate-limit configuration")

        self.app = app
        self.limit = limit
        self.window_seconds = window_seconds
        self.requests = {}
        self.lock = asyncio.Lock()

    async def __call__(self, scope, receive, send):
        if (
            scope["type"] != "http"
            or not scope["path"].startswith("/v1/")
            or scope.get("method") == "OPTIONS"
        ):
            await self.app(scope, receive, send)
            return

        client = scope.get("client")
        client_ip = client[0] if client else "unknown"
        now = time.monotonic()

        async with self.lock:
            if len(self.requests) >= 1000:
                expired = [
                    ip
                    for ip, entries in self.requests.items()
                    if not entries
                    or now - entries[-1] >= self.window_seconds
                ]
                for ip in expired:
                    del self.requests[ip]

            capacity_exceeded = (
                client_ip not in self.requests
                and len(self.requests) >= 1000
            )

            if capacity_exceeded:
                retry_after = max(1, math.ceil(self.window_seconds))
            else:
                history = self.requests.setdefault(client_ip, deque())

                while history and now - history[0] >= self.window_seconds:
                    history.popleft()

                if len(history) >= self.limit:
                    retry_after = max(
                        1,
                        math.ceil(self.window_seconds - (now - history[0])),
                    )
                else:
                    history.append(now)
                    retry_after = None

        if retry_after is not None:
            response = JSONResponse(
                {"detail": "Rate limit exceeded."},
                status_code=429,
                headers={"Retry-After": str(retry_after)},
            )
            await response(scope, receive, send)
            return

        await self.app(scope, receive, send)
