"""Widget feedback list tests: the DatabaseService query and the
GET /feedback owner endpoint.

Run from backend/: python -m unittest tests.test_widget_feedback_list -v
No Supabase, no network - DatabaseService._request is mocked and the
endpoint is called with a stub db.
"""
import asyncio
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.routes import feedback
from app.core.config import Settings
from app.services.db import DatabaseService


def _settings():
    return Settings(
        supabase_url="https://x.supabase.co",
        supabase_service_role_key="k",
        groq_api_key="g",
        jwt_secret="s",
    )


class _FakeResponse:
    def __init__(self, payload):
        self._payload = payload

    def json(self):
        return self._payload


_ROWS = [
    {
        "id": "f1",
        "widget_id": "w1",
        "rating": "helpful",
        "question": "What is Ragora?",
        "bot_message": "Ragora is a chatbot platform.",
        "created_at": "2026-12-06T10:00:00+00:00",
    },
    {
        "id": "f2",
        "widget_id": "w1",
        "rating": "not_helpful",
        "question": "How much does it cost?",
        "bot_message": "I do not know based on the provided documents.",
        "created_at": "2026-12-06T09:00:00+00:00",
    },
]


class _StubDb:
    def __init__(self, rows):
        self.rows = rows
        self.calls = []

    async def get_widget_feedback(self, owner_user_id, limit=100):
        self.calls.append({"owner_user_id": owner_user_id, "limit": limit})
        return self.rows


class TestGetWidgetFeedback(unittest.TestCase):
    def test_returns_rows_newest_first(self):
        db = DatabaseService(_settings())
        calls = []

        async def fake_request(method, path, **kwargs):
            calls.append((method, path, kwargs.get("params") or {}))
            return _FakeResponse(list(_ROWS))

        db._request = fake_request
        result = asyncio.run(db.get_widget_feedback("u1", limit=100))
        self.assertEqual(result, _ROWS)
        method, path, params = calls[0]
        self.assertEqual(method, "GET")
        self.assertEqual(path, "widget_feedback")
        self.assertEqual(params["owner_user_id"], "eq.u1")
        self.assertEqual(params["order"], "created_at.desc")
        self.assertEqual(params["limit"], "100")
        self.assertEqual(
            params["select"], "id,widget_id,rating,question,bot_message,created_at"
        )

    def test_limit_is_passed_through(self):
        db = DatabaseService(_settings())
        calls = []

        async def fake_request(method, path, **kwargs):
            calls.append(kwargs.get("params") or {})
            return _FakeResponse([])

        db._request = fake_request
        asyncio.run(db.get_widget_feedback("u1", limit=5))
        self.assertEqual(calls[0]["limit"], "5")


class TestFeedbackEndpoint(unittest.TestCase):
    def test_returns_workspace_rows(self):
        db = _StubDb(list(_ROWS))
        result = asyncio.run(
            feedback(limit=100, user={"workspace": "u1"}, db=db)
        )
        self.assertEqual(result, {"feedback": _ROWS})
        self.assertEqual(db.calls, [{"owner_user_id": "u1", "limit": 100}])

    def test_empty_workspace_returns_empty_list(self):
        db = _StubDb([])
        result = asyncio.run(
            feedback(limit=100, user={"workspace": "u1"}, db=db)
        )
        self.assertEqual(result, {"feedback": []})


if __name__ == "__main__":
    unittest.main()
