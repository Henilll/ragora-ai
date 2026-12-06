"""Issue #24 tests: reads are bounded and pushed to the database -
limits, date filters and counts happen in the query, not in Python.

Run from backend/: python -m unittest tests.test_bounded_reads -v
No Supabase, no network - DatabaseService._request is stubbed.
"""
import asyncio
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import Settings
from app.services.db import DatabaseService, _parse_content_range_total


def _settings():
    return Settings(
        supabase_url="https://x.supabase.co",
        supabase_service_role_key="k",
        groq_api_key="g",
        jwt_secret="s",
    )


class _FakeResponse:
    def __init__(self, payload, headers=None):
        self._payload = payload
        self.headers = headers or {}

    def json(self):
        return self._payload


class TestContentRangeParsing(unittest.TestCase):
    def test_star_total(self):
        self.assertEqual(_parse_content_range_total("*/42"), 42)

    def test_range_total(self):
        self.assertEqual(_parse_content_range_total("0-0/7"), 7)

    def test_missing_or_star_is_none(self):
        self.assertIsNone(_parse_content_range_total(""))
        self.assertIsNone(_parse_content_range_total("*/ *".replace(" ", "")))


class TestCount(unittest.TestCase):
    def test_count_from_header_without_fetching_rows(self):
        db = DatabaseService(_settings())
        calls = []

        async def fake_request(method, path, **kwargs):
            calls.append((method, path, kwargs))
            return _FakeResponse([], headers={"Content-Range": "*/42"})

        db._request = fake_request
        self.assertEqual(asyncio.run(db._count("chats")), 42)
        self.assertEqual(len(calls), 1)
        self.assertEqual(calls[0][2]["params"]["limit"], "0")
        self.assertEqual(calls[0][2]["headers"], {"Prefer": "count=exact"})

    def test_count_falls_back_to_rows_when_header_missing(self):
        db = DatabaseService(_settings())
        calls = []

        async def fake_request(method, path, **kwargs):
            calls.append(kwargs.get("params", {}))
            if len(calls) == 1:
                return _FakeResponse([])
            return _FakeResponse([{"id": "a"}, {"id": "b"}, {"id": "c"}])

        db._request = fake_request
        self.assertEqual(asyncio.run(db._count("chats")), 3)
        self.assertEqual(len(calls), 2)


class TestBoundedReads(unittest.TestCase):
    def test_get_history_passes_limit(self):
        db = DatabaseService(_settings())
        captured = {}

        async def fake_request(method, path, **kwargs):
            captured.update(kwargs.get("params") or {})
            return _FakeResponse([])

        db._request = fake_request
        asyncio.run(db.get_history("ws", limit=25))
        self.assertEqual(captured.get("limit"), "25")

    def test_get_documents_passes_limit_and_offset(self):
        db = DatabaseService(_settings())
        captured = {}

        async def fake_request(method, path, **kwargs):
            captured.update(kwargs.get("params") or {})
            return _FakeResponse([])

        db._request = fake_request
        asyncio.run(db.get_documents("ws", limit=10, offset=20))
        self.assertEqual(captured.get("limit"), "10")
        self.assertEqual(captured.get("offset"), "20")

    def test_get_documents_without_limit_sends_no_limit(self):
        db = DatabaseService(_settings())
        captured = {}

        async def fake_request(method, path, **kwargs):
            captured.update(kwargs.get("params") or {})
            return _FakeResponse([])

        db._request = fake_request
        asyncio.run(db.get_documents("ws"))
        self.assertNotIn("limit", captured)

    def test_get_widget_chats_passes_since_filter(self):
        db = DatabaseService(_settings())
        captured = {}

        async def fake_request(method, path, **kwargs):
            captured.update(kwargs.get("params") or {})
            return _FakeResponse([])

        db._request = fake_request
        asyncio.run(db.get_widget_chats("ws", since="2026-11-06T00:00:00"))
        self.assertEqual(captured.get("timestamp"), "gte.2026-11-06T00:00:00")

    def test_feedback_counts_use_two_count_queries(self):
        db = DatabaseService(_settings())
        calls = []

        async def fake_request(method, path, **kwargs):
            calls.append(kwargs.get("params") or {})
            rating = (kwargs.get("params") or {}).get("rating", "")
            total = "5" if rating == "eq.helpful" else "2"
            return _FakeResponse([], headers={"Content-Range": f"*/{total}"})

        db._request = fake_request
        counts = asyncio.run(db.get_widget_feedback_counts("ws"))
        self.assertEqual(counts, {"helpful": 5, "not_helpful": 2})
        self.assertEqual(len(calls), 2)
        self.assertEqual({call["rating"] for call in calls}, {"eq.helpful", "eq.not_helpful"})


class TestAdminOverviewCounts(unittest.TestCase):
    def test_overview_uses_counts_not_row_fetches(self):
        db = DatabaseService(_settings())
        requested_paths = []

        async def fake_request(method, path, **kwargs):
            requested_paths.append(path)
            return _FakeResponse([{"id": "d1", "status": "ready", "chunk_count": 3}])

        async def fake_count(path, params=None):
            return {"chats": 100, "chat_widgets": 7, "widget_chats": 500, "api_keys": 6}.get(path, 0)

        db._request = fake_request
        db._count = fake_count
        db.list_users = lambda limit=100: asyncio.sleep(0, result=[{"is_admin": True}])
        db.list_auth_users = lambda per_page=200: asyncio.sleep(0, result=[{"id": "u1"}])
        overview = asyncio.run(db.admin_overview())
        self.assertEqual(overview["chats"], 100)
        self.assertEqual(overview["widget_messages"], 500)
        self.assertEqual(overview["widgets"], 7)
        self.assertEqual(overview["api_keys"], 6)
        self.assertEqual(overview["documents"], 1)
        self.assertEqual(overview["chunks"], 3)
        # No full-table fetch of chats / widget_chats / chat_widgets / api_keys.
        self.assertNotIn("chats", requested_paths)
        self.assertNotIn("widget_chats", requested_paths)
        self.assertNotIn("chat_widgets", requested_paths)
        self.assertNotIn("api_keys", requested_paths)


if __name__ == "__main__":
    unittest.main()
