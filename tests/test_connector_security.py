"""Regression tests for the Produck connector's URL restrictions."""

import asyncio
import socket
import unittest
from unittest.mock import patch

from scripts.connector import public_host


def fake_dns(host, port, *, type):
    """Return a controlled DNS answer without accessing the network."""
    addresses = {
        "docs.example.com": ["93.184.216.34"],
        "private.example.com": ["192.168.1.10"],
        "mixed.example.com": ["93.184.216.34", "127.0.0.1"],
    }
    return [
        (socket.AF_INET, socket.SOCK_STREAM, 6, "", (ip, 0))
        for ip in addresses.get(host, [])
    ]


class ConnectorSecurityTests(unittest.TestCase):
    def check_url(self, url):
        async def run():
            with patch(
                "asyncio.BaseEventLoop.getaddrinfo",
                side_effect=fake_dns,
            ):
                return await public_host(url)

        return asyncio.run(run())

    def test_public_https_url_allowed(self):
        self.assertTrue(self.check_url("https://docs.example.com/guide"))

    def test_private_dns_address_rejected(self):
        self.assertFalse(self.check_url("https://private.example.com/"))

    def test_mixed_public_private_dns_rejected(self):
        self.assertFalse(self.check_url("https://mixed.example.com/"))

    def test_loopback_url_rejected(self):
        self.assertFalse(self.check_url("http://127.0.0.1/"))

    def test_localhost_rejected(self):
        self.assertFalse(self.check_url("http://localhost/"))

    def test_credentials_rejected(self):
        self.assertFalse(
            self.check_url("https://user:password@docs.example.com/")
        )

    def test_nonstandard_port_rejected(self):
        self.assertFalse(self.check_url("https://docs.example.com:8080/"))

    def test_non_http_scheme_rejected(self):
        self.assertFalse(self.check_url("file:///etc/passwd"))

    def test_internal_domain_rejected(self):
        self.assertFalse(self.check_url("https://service.internal/"))


if __name__ == "__main__":
    unittest.main()
