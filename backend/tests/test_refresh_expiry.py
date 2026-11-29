"""Regression tests for issue #6: refresh tokens must expire.

Run from backend/: python -m unittest tests.test_refresh_expiry -v
No Supabase, no LLM, no network.
"""
import asyncio
import sys
import unittest
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import Settings
from app.services.auth import refresh_expiry
from app.services.db import DatabaseService


class _FakeResponse:
    def __init__(self, rows):
        self._rows = rows

    def json(self):
        return self._rows


class TestRefreshExpiry(unittest.TestCase):
    def test_refresh_expiry_is_30_days(self):
        settings = Settings(
            supabase_url="https://example.supabase.co",
            supabase_service_role_key="key",
            groq_api_key="groq",
            jwt_secret="secret",
        )
        expiry = refresh_expiry(settings)
        delta = expiry - datetime.now().astimezone(expiry.tzinfo)
        self.assertAlmostEqual(delta.total_seconds(), 30 * 86400, delta=5)

    def test_get_refresh_session_filters_on_expires_at(self):
        captured = {}

        async def fake_request(method, table, params=None, json=None):
            captured["params"] = params
            return _FakeResponse([{"token_hash": "abc", "user_id": "u1"}])

        db = DatabaseService.__new__(DatabaseService)
        db._request = fake_request  # type: ignore[method-assign]
        result = asyncio.run(db.get_refresh_session("abc"))
        self.assertEqual(result["user_id"], "u1")
        self.assertIn("expires_at", captured["params"])
        self.assertTrue(
            captured["params"]["expires_at"].startswith("gt."),
            captured["params"],
        )
        # The cutoff must be in the future (now), not a fixed past date.
        cutoff = datetime.fromisoformat(captured["params"]["expires_at"][3:])
        self.assertGreater(cutoff, datetime.utcnow() - timedelta(seconds=5))
        self.assertLess(cutoff, datetime.utcnow() + timedelta(seconds=5))


if __name__ == "__main__":
    unittest.main()
