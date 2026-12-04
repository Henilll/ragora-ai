"""Site visitors tests: the widget visit beacon and the
GET /admin/site-visitors aggregation.

Run from backend/: python -m unittest tests.test_site_visitors -v
No Supabase, no network - DatabaseService._request and the widget lookup
are mocked.
"""
import asyncio
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import HTTPException, Request

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.routes import widget_visit
from app.core.config import Settings
from app.models.schemas import WidgetVisitRequest
from app.services.db import DatabaseService
from app.services.errors import ExternalServiceError
from app.services.rate_limit import reset_rate_limits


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


def _request(headers=None):
    raw = [(k.lower().encode(), v.encode()) for k, v in (headers or {}).items()]
    return Request({"type": "http", "method": "POST", "path": "/visit", "headers": raw, "client": ("127.0.0.1", 5000)})


def _date(days_ago: int) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=days_ago)).date().isoformat()


def _iso(hours_ago: float) -> str:
    return (datetime.now(timezone.utc) - timedelta(hours=hours_ago)).isoformat()


_WIDGET = {
    "widget_id": "w1",
    "user_id": "u1",
    "title": "Help",
    "welcome_message": "Hi",
    "suggested_questions": [],
    "theme": "light",
    "accent_color": "#E8490F",
    "secondary_color": "#0C0E11",
    "logo_url": "",
    "icon_label": "Chat",
    "company_name": "Acme",
    "company_site": "https://acme.example",
    "company_email": "hi@acme.example",
    "launcher_style": "circle",
    "launcher_circle_size": 60,
    "launcher_pill_size": 56,
    "border_radius": 12,
    "launcher_label": "Chat",
    "input_placeholder": "Ask...",
    "position": "bottom-right",
    "collect_leads": False,
    "is_enabled": True,
    "allowed_domains": [],
}


class _StubDb:
    def __init__(self, widget):
        self.widget = widget
        self.visits = []

    async def get_widget_any(self, widget_id):
        return self.widget

    async def insert_widget_visit(self, widget_id, owner_user_id, visitor_id, country_code=None, city=None):
        self.visits.append(
            {"widget_id": widget_id, "visitor_id": visitor_id, "country_code": country_code, "city": city}
        )
        return True


class TestInsertWidgetVisit(unittest.TestCase):
    def test_success_returns_true(self):
        db = DatabaseService(_settings())
        calls = []

        async def fake_request(method, path, **kwargs):
            calls.append(kwargs.get("json") or {})
            return _FakeResponse({})

        db._request = fake_request
        result = asyncio.run(
            db.insert_widget_visit("w1", "u1", "v1", country_code="IN", city="Mumbai")
        )
        self.assertTrue(result)
        self.assertEqual(calls[0]["visit_date"], _date(0))
        self.assertEqual(calls[0]["visitor_id"], "v1")

    def test_conflict_returns_false(self):
        db = DatabaseService(_settings())

        async def fake_request(method, path, **kwargs):
            raise ExternalServiceError("Supabase", 409, "duplicate key")

        db._request = fake_request
        result = asyncio.run(db.insert_widget_visit("w1", "u1", "v1"))
        self.assertFalse(result)

    def test_other_error_raises(self):
        db = DatabaseService(_settings())

        async def fake_request(method, path, **kwargs):
            raise ExternalServiceError("Supabase", 500, "boom")

        db._request = fake_request
        with self.assertRaises(ExternalServiceError):
            asyncio.run(db.insert_widget_visit("w1", "u1", "v1"))


class TestAdminSiteVisitors(unittest.TestCase):
    def test_aggregation(self):
        db = DatabaseService(_settings())
        rows = [
            {"visitor_id": "v1", "widget_id": "w1", "visit_date": _date(0), "country_code": "IN", "city": "Mumbai", "created_at": _iso(1)},
            {"visitor_id": "v1", "widget_id": "w1", "visit_date": _date(1), "country_code": "IN", "city": "Mumbai", "created_at": _iso(25)},
            {"visitor_id": "v4", "widget_id": "w1", "visit_date": _date(2), "country_code": "US", "city": "New York", "created_at": _iso(49)},
            {"visitor_id": "v2", "widget_id": "w1", "visit_date": _date(5), "country_code": "US", "city": "Boston", "created_at": _iso(121)},
            {"visitor_id": "v4", "widget_id": "w1", "visit_date": _date(10), "country_code": "IN", "city": "Delhi", "created_at": _iso(241)},
            {"visitor_id": "v3", "widget_id": "w2", "visit_date": _date(40), "country_code": None, "city": None, "created_at": _iso(961)},
        ]

        async def fake_request(method, path, **kwargs):
            return _FakeResponse(rows)

        db._request = fake_request
        result = asyncio.run(db.admin_site_visitors(days=90))
        self.assertEqual(result["total_visitors"], 4)
        self.assertEqual(result["visitors_today"], 1)
        self.assertEqual(result["visitors_7d"], 3)
        self.assertEqual(result["visitors_30d"], 3)
        self.assertEqual(result["total_visits"], 6)
        self.assertEqual(len(result["daily"]), 90)
        self.assertEqual(sum(day["visitors"] for day in result["daily"]), 6)
        self.assertEqual(result["daily"][-1], {"date": _date(0), "visitors": 1})
        # v4 counts once, under their latest country (US, not IN).
        by_country = {row["country_code"]: row["visitors"] for row in result["by_country"]}
        self.assertEqual(by_country, {"US": 2, "IN": 1, "": 1})
        by_widget = {row["widget_id"]: row["visitors"] for row in result["by_widget"]}
        self.assertEqual(by_widget, {"w1": 3, "w2": 1})
        self.assertEqual(len(result["recent_visits"]), 6)
        self.assertEqual(result["recent_visits"][0]["visitor_id"], "v1")


class TestWidgetVisitEndpoint(unittest.TestCase):
    def setUp(self):
        reset_rate_limits()

    def test_allows_and_records_with_geo(self):
        db = _StubDb(dict(_WIDGET))
        result = asyncio.run(
            widget_visit(
                "w1",
                WidgetVisitRequest(visitor_id="v9"),
                _request({"x-vercel-ip-country": "in", "x-vercel-ip-city": "Ahmedabad", "origin": "https://acme.example"}),
                db,
            )
        )
        self.assertEqual(result, {"ok": True})
        self.assertEqual(len(db.visits), 1)
        self.assertEqual(db.visits[0]["country_code"], "IN")
        self.assertEqual(db.visits[0]["city"], "Ahmedabad")

    def test_unknown_widget_404(self):
        db = _StubDb(None)
        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(widget_visit("w1", WidgetVisitRequest(visitor_id="v9"), _request(), db))
        self.assertEqual(ctx.exception.status_code, 404)

    def test_unlisted_origin_403(self):
        widget = dict(_WIDGET, allowed_domains=["example.com"])
        db = _StubDb(widget)
        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(
                widget_visit(
                    "w1",
                    WidgetVisitRequest(visitor_id="v9"),
                    _request({"origin": "https://evil.com"}),
                    db,
                )
            )
        self.assertEqual(ctx.exception.status_code, 403)
        self.assertEqual(db.visits, [])

    def test_disabled_widget_returns_ok_without_recording(self):
        widget = dict(_WIDGET, is_enabled=False)
        db = _StubDb(widget)
        result = asyncio.run(widget_visit("w1", WidgetVisitRequest(visitor_id="v9"), _request(), db))
        self.assertEqual(result, {"ok": True})
        self.assertEqual(db.visits, [])


if __name__ == "__main__":
    unittest.main()
