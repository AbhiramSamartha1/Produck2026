"""ASGI-level tests for request-size enforcement."""

import asyncio
import unittest

from app.main import RequestSizeLimit, MAX_REQUEST_BYTES


class RequestStreamingTests(unittest.TestCase):
    def test_oversized_chunked_body_returns_413(self):
        async def run():
            events = []
            chunks = iter([
                {
                    "type": "http.request",
                    "body": b"x" * MAX_REQUEST_BYTES,
                    "more_body": True,
                },
                {
                    "type": "http.request",
                    "body": b"x",
                    "more_body": False,
                },
            ])

            async def receive():
                return next(chunks)

            async def send(message):
                events.append(message)

            async def application(scope, receive, send):
                while True:
                    message = await receive()
                    if not message.get("more_body", False):
                        break
                await send({
                    "type": "http.response.start",
                    "status": 200,
                    "headers": [],
                })
                await send({
                    "type": "http.response.body",
                    "body": b"ok",
                })

            middleware = RequestSizeLimit(application)
            await middleware(
                {
                    "type": "http",
                    "path": "/v1/answer",
                    "method": "POST",
                    "headers": [],
                },
                receive,
                send,
            )
            return events

        events = asyncio.run(run())
        statuses = [
            event["status"]
            for event in events
            if event["type"] == "http.response.start"
        ]
        self.assertEqual(statuses, [413])


if __name__ == "__main__":
    unittest.main()
