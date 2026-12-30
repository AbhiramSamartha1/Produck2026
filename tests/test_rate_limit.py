"""Tests for the single-process API rate limiter."""

import asyncio
import unittest
from unittest.mock import patch

from app.rate_limit import RateLimitMiddleware


class RateLimitTests(unittest.TestCase):
    def setUp(self):
        self.calls = 0

        async def application(scope, receive, send):
            self.calls += 1
            await send({
                "type": "http.response.start",
                "status": 200,
                "headers": [],
            })
            await send({
                "type": "http.response.body",
                "body": b"ok",
            })

        self.limiter = RateLimitMiddleware(
            application, limit=2, window_seconds=10
        )

    def request(self, ip="127.0.0.1", path="/v1/find", method="POST"):
        async def execute():
            messages = []

            async def receive():
                return {
                    "type": "http.request",
                    "body": b"",
                    "more_body": False,
                }

            async def send(message):
                messages.append(message)

            scope = {
                "type": "http",
                "path": path,
                "method": method,
                "client": (ip, 12345),
            }

            await self.limiter(scope, receive, send)
            response = next(
                m for m in messages
                if m["type"] == "http.response.start"
            )
            return response

        return asyncio.run(execute())

    def test_limit_returns_429_and_retry_after(self):
        self.assertEqual(self.request()["status"], 200)
        self.assertEqual(self.request()["status"], 200)

        response = self.request()
        self.assertEqual(response["status"], 429)
        headers = dict(response["headers"])
        self.assertEqual(headers[b"retry-after"], b"10")
        self.assertEqual(self.calls, 2)

    def test_clients_have_independent_limits(self):
        self.request(ip="192.0.2.1")
        self.request(ip="192.0.2.1")
        self.assertEqual(self.request(ip="192.0.2.1")["status"], 429)
        self.assertEqual(self.request(ip="192.0.2.2")["status"], 200)

    def test_limit_expires(self):
        with patch("app.rate_limit.time.monotonic", return_value=100):
            self.request()
            self.request()
            self.assertEqual(self.request()["status"], 429)

        with patch("app.rate_limit.time.monotonic", return_value=111):
            self.assertEqual(self.request()["status"], 200)

    def test_health_is_exempt(self):
        for _ in range(4):
            self.assertEqual(
                self.request(path="/health", method="GET")["status"],
                200,
            )

    def test_options_is_exempt(self):
        for _ in range(4):
            self.assertEqual(
                self.request(method="OPTIONS")["status"],
                200,
            )


    def test_client_capacity_and_recovery(self):
        with patch("app.rate_limit.time.monotonic", return_value=100):
            for i in range(1000):
                response = self.request(ip=f"192.0.{i // 256}.{i % 256}")
                self.assertEqual(response["status"], 200)

            self.assertEqual(len(self.limiter.requests), 1000)

            response = self.request(ip="198.51.100.1")
            self.assertEqual(response["status"], 429)
            self.assertEqual(len(self.limiter.requests), 1000)

            existing = self.request(ip="192.0.0.0")
            self.assertEqual(existing["status"], 200)

        with patch("app.rate_limit.time.monotonic", return_value=111):
            recovered = self.request(ip="198.51.100.1")
            self.assertEqual(recovered["status"], 200)
            self.assertLessEqual(len(self.limiter.requests), 1000)


if __name__ == "__main__":
    unittest.main()
