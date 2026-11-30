"""Admin Visitors tests: geo capture on widget chats and the
GET /admin/visitors aggregation.

Run from backend/: python -m unittest tests.test_admin_visitors -v
No Supabase, no network - DatabaseService._request is mocked.
"""
import asyncio
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi import Request

from app.api.routes import _visitor_geo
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


def _iso(hours_ago: float) -> str:
    return (datetime.now(timezone.utc) - timedelta(hours=hours_ago)).isoformat()


class TestAdminVisitors(unittest.TestCase):
    def test_aggregation_counts_and_countries(self):
        db = DatabaseService(_settings())
        captured = {}
        rows = [
            {"visitor_id": "v1", "widget_id": "w1", "country_code": "IN", "city": "Mumbai", "timestamp": _iso(1)},
            {"visitor_id": "v1", "widget_id": "w1", "country_code": "IN", "city": "Mumbai", "timestamp": _iso(48)},
            {"visitor_id": "v1", "widget_id": "w1", "country_code": "IN", "city": "Mumbai", "timestamp": _iso(240)},
            {"visitor_id": "v2", "widget_id": "w1", "country_code": "US", "city": "New York", "timestamp": _iso(120)},
            {"visitor_id": "v3", "widget_id": "w2", "country_code": None, "city": None, "timestamp": _iso(960)},
            {"visitor_id": "v4", "widget_id": "w1", "country_code": "in", "city": "Delhi", "timestamp": _iso(480)},
        ]

        async def fake_request(method, path, **kwargs):
            captured.update(kwargs.get("params") or {})
            return _FakeResponse(rows)

        db._request = fake_request
        result = asyncio.run(db.admin_visitors(days=90))
        self.assertEqual(result["days"], 90)
        self.assertEqual(result["total_visitors"], 4)
        self.assertEqual(result["visitors_today"], 1)
        self.assertEqual(result["visitors_7d"], 2)
        self.assertEqual(result["visitors_30d"], 3)
        self.assertTrue(captured["timestamp"].startswith("gte."))
        by_country = {row["country_code"]: row for row in result["by_country"]}
        self.assertEqual(by_country["IN"]["visitors"], 2)
        self.assertEqual(by_country["IN"]["messages"], 4)
        self.assertEqual(by_country["US"]["visitors"], 1)
        self.assertEqual(by_country[""]["visitors"], 1)
        recent = result["recent_visitors"]
        self.assertEqual([row["visitor_id"] for row in recent], ["v1", "v2", "v4", "v3"])
        self.assertEqual(recent[0]["messages"], 3)
        self.assertEqual(recent[0]["city"], "Mumbai")
        self.assertEqual(recent[3]["country_code"], "")

    def test_empty_window(self):
        db = DatabaseService(_settings())

        async def fake_request(method, path, **kwargs):
            return _FakeResponse([])

        db._request = fake_request
        result = asyncio.run(db.admin_visitors(days=30))
        self.assertEqual(result["total_visitors"], 0)
        self.assertEqual(result["by_country"], [])
        self.assertEqual(result["recent_visitors"], [])

    def test_insert_widget_chat_sends_geo(self):
        db = DatabaseService(_settings())
        captured = {}

        async def fake_request(method, path, **kwargs):
            captured.update(kwargs.get("json") or {})
            return _FakeResponse([{"id": "c1"}])

        db._request = fake_request
        asyncio.run(db.insert_widget_chat("w1", "owner", "v1", "hi", "user", country_code="IN", city="Mumbai"))
        self.assertEqual(captured.get("country_code"), "IN")
        self.assertEqual(captured.get("city"), "Mumbai")


def _request_with_headers(headers: dict) -> Request:
    raw = [(name.lower().encode(), value.encode()) for name, value in headers.items()]
    return Request({"type": "http", "headers": raw})


class TestVisitorGeo(unittest.TestCase):
    def test_vercel_headers(self):
        geo = _visitor_geo(_request_with_headers({
            "x-vercel-ip-country": "in",
            "x-vercel-ip-city": "Ahmedabad",
        }))
        self.assertEqual(geo, {"country_code": "IN", "city": "Ahmedabad"})

    def test_city_is_url_decoded(self):
        geo = _visitor_geo(_request_with_headers({
            "x-vercel-ip-country": "US",
            "x-vercel-ip-city": "New%20York",
        }))
        self.assertEqual(geo["city"], "New York")

    def test_bad_country_code_dropped(self):
        geo = _visitor_geo(_request_with_headers({"x-vercel-ip-country": "USA"}))
        self.assertEqual(geo, {"country_code": None, "city": None})

    def test_no_headers(self):
        self.assertEqual(_visitor_geo(_request_with_headers({})), {"country_code": None, "city": None})


if __name__ == "__main__":
    unittest.main()
