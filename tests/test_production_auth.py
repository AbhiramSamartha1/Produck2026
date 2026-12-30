"""Regression tests for production API-key configuration."""

import os
import subprocess
import sys
import unittest


class ProductionAuthTests(unittest.TestCase):
    def check_startup(self, app_env, api_key, should_succeed):
        env = os.environ.copy()
        env.pop("APP_ENV", None)
        env.pop("EVIDENCE_API_KEY", None)

        if app_env is not None:
            env["APP_ENV"] = app_env

        if api_key is not None:
            env["EVIDENCE_API_KEY"] = api_key

        result = subprocess.run(
            [sys.executable, "-c", "from app.main import app"],
            env=env,
            capture_output=True,
            text=True,
            timeout=15,
        )

        if should_succeed:
            self.assertEqual(result.returncode, 0, result.stderr)
        else:
            self.assertNotEqual(result.returncode, 0)
            self.assertIn(
                "EVIDENCE_API_KEY must be configured",
                result.stderr,
            )

    def test_development_without_key(self):
        self.check_startup(None, None, True)

    def test_development_with_key(self):
        self.check_startup("development", "test-secret", True)

    def test_production_without_key(self):
        self.check_startup("production", None, False)

    def test_production_with_key(self):
        self.check_startup("production", "test-secret", True)


if __name__ == "__main__":
    unittest.main()
