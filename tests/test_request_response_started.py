"""Verify request limits do not produce duplicate HTTP responses."""

import asyncio
import unittest

from app.main import RequestSizeLimit, MAX_REQUEST_BYTES, RequestBodyTooLarge


class ResponseStartedTests(unittest.TestCase):
    def test_no_second_response_after_response_started(self):
        async def run():
            events = []
            chunks = iter([
                {
                    "type": "http.request",
                    "body": b"x" * (MAX_REQUEST_BYTES + 1),
                    "more_body": False,
                }
            ])

            async def receive():
                return next(chunks)

            async def send(message):
                events.append(message)

            async def application(scope, receive, send):
                await send({
                    "type": "http.response.start",
                    "status": 200,
                    "headers": [],
                })
                await receive()
                await send({
                    "type": "http.response.body",
                    "body": b"ok",
                })

            middleware = RequestSizeLimit(application)
            aborted = False
            try:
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
            except RequestBodyTooLarge:
                aborted = True

            return events, aborted

        events, aborted = asyncio.run(run())

        statuses = [
            event["status"]
            for event in events
            if event["type"] == "http.response.start"
        ]

        self.assertEqual(statuses, [200])
        self.assertTrue(aborted)


if __name__ == "__main__":
    unittest.main()
