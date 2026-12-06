"""Leads inbox tests: the dedicated POST /widgets/{id}/leads path and the
GET /leads parser that turns "Lead from website - ..." chat rows back into
structured leads.

Calls the real handlers with a mocked db. No Supabase, no LLM, no network.
"""
import asyncio
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

from fastapi import HTTPException, Request

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.routes import _parse_lead_message, leads, widget_lead
from app.models.schemas import WidgetLeadRequest
from app.services.rate_limit import reset_rate_limits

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
    "collect_leads": True,
    "is_enabled": True,
    "allowed_domains": [],
    "fallback_message": "I do not know.",
}


def _request(ip="127.0.0.1", origin=None):
    headers = {"x-real-ip": ip}
    if origin:
        headers["origin"] = origin
    raw = [(k.lower().encode(), v.encode()) for k, v in headers.items()]
    return Request({"type": "http", "method": "POST", "path": "/widgets/w1/leads", "headers": raw, "client": ("127.0.0.1", 5000)})


class _FakeDb:
    def __init__(self, widget=None, chats=None):
        self.widget = dict(_WIDGET) if widget is None else widget
        self.chats = chats or []
        self.inserted = []

    async def get_widget_any(self, widget_id):
        return self.widget

    async def insert_widget_chat(self, widget_id, owner_user_id, visitor_id, message, role, **kwargs):
        self.inserted.append({"widget_id": widget_id, "owner_user_id": owner_user_id, "visitor_id": visitor_id, "message": message, "role": role})

    async def get_widget_chats(self, user_id, limit=500, since=None):
        return list(self.chats)


def _run(coro):
    return asyncio.new_event_loop().run_until_complete(coro)


class TestParseLeadMessage(unittest.TestCase):
    def test_valid(self):
        row = {"message": "Lead from website - Name: Priya Shah, Email: priya@example.com, Message: Need a demo", "widget_id": "w1", "visitor_id": "v1", "timestamp": "2026-12-07T10:00:00"}
        lead = _parse_lead_message(row)
        self.assertEqual(lead["name"], "Priya Shah")
        self.assertEqual(lead["email"], "priya@example.com")
        self.assertEqual(lead["message"], "Need a demo")

    def test_name_with_comma(self):
        row = {"message": "Lead from website - Name: Shah, Priya, Email: priya@example.com, Message: Hi", "widget_id": "w1", "visitor_id": "v1", "timestamp": "2026-12-07T10:00:00"}
        self.assertEqual(_parse_lead_message(row)["name"], "Shah, Priya")

    def test_message_with_commas(self):
        row = {"message": "Lead from website - Name: A, Email: a@x.com, Message: hello, I need pricing, urgently", "widget_id": "w1", "visitor_id": "v1", "timestamp": "2026-12-07T10:00:00"}
        self.assertEqual(_parse_lead_message(row)["message"], "hello, I need pricing, urgently")

    def test_normal_chat_is_not_a_lead(self):
        row = {"message": "What is your refund policy?", "widget_id": "w1", "visitor_id": "v1", "timestamp": "2026-12-07T10:00:00"}
        self.assertIsNone(_parse_lead_message(row))

    def test_bad_email_is_not_a_lead(self):
        row = {"message": "Lead from website - Name: A, Email: not-an-email, Message: Hi", "widget_id": "w1", "visitor_id": "v1", "timestamp": "2026-12-07T10:00:00"}
        self.assertIsNone(_parse_lead_message(row))


class TestWidgetLeadEndpoint(unittest.TestCase):
    def setUp(self):
        reset_rate_limits()

    def _payload(self, **over):
        data = {"visitor_id": "v1", "name": "Priya Shah", "email": "priya@example.com", "message": "Need a demo"}
        data.update(over)
        return WidgetLeadRequest(**data)

    def test_success_saves_canonical_message(self):
        db = _FakeDb()
        res = _run(widget_lead("w1", self._payload(), _request(), db))
        self.assertTrue(res.ok)
        self.assertEqual(len(db.inserted), 1)
        self.assertEqual(db.inserted[0]["message"], "Lead from website - Name: Priya Shah, Email: priya@example.com, Message: Need a demo")
        self.assertEqual(db.inserted[0]["role"], "user")

    def test_unknown_widget_404(self):
        db = _FakeDb(widget={})
        with self.assertRaises(HTTPException) as ctx:
            _run(widget_lead("w1", self._payload(), _request(), db))
        self.assertEqual(ctx.exception.status_code, 404)

    def test_disabled_widget_404(self):
        db = _FakeDb(widget={**_WIDGET, "is_enabled": False})
        with self.assertRaises(HTTPException) as ctx:
            _run(widget_lead("w1", self._payload(), _request(), db))
        self.assertEqual(ctx.exception.status_code, 404)

    def test_origin_not_allowed_403(self):
        db = _FakeDb(widget={**_WIDGET, "allowed_domains": ["acme.example"]})
        with self.assertRaises(HTTPException) as ctx:
            _run(widget_lead("w1", self._payload(), _request(origin="https://evil.example"), db))
        self.assertEqual(ctx.exception.status_code, 403)

    def test_invalid_email_400(self):
        db = _FakeDb()
        with self.assertRaises(HTTPException) as ctx:
            _run(widget_lead("w1", self._payload(email="no-at-sign"), _request(), db))
        self.assertEqual(ctx.exception.status_code, 400)
        self.assertEqual(db.inserted, [])


class TestLeadsList(unittest.TestCase):
    def _rows(self):
        return [
            {"message": "What is your refund policy?", "widget_id": "w1", "visitor_id": "v9", "timestamp": "2026-12-07T09:00:00"},
            {"message": "Lead from website - Name: Priya Shah, Email: priya@example.com, Message: Need a demo", "widget_id": "w1", "visitor_id": "v1", "timestamp": "2026-12-07T10:00:00"},
            {"message": "Lead from website - Name: Priya Shah, Email: priya@example.com, Message: Need a demo", "widget_id": "w1", "visitor_id": "v1", "timestamp": "2026-12-07T10:01:00"},
            {"message": "Lead from website - Name: Arjun Mehta, Email: arjun@example.com, Message: Pricing please", "widget_id": "w1", "visitor_id": "v2", "timestamp": "2026-12-07T11:00:00"},
        ]

    def test_parses_dedupes_and_sorts_newest_first(self):
        db = _FakeDb(chats=self._rows())
        res = _run(leads(user_id="ws1", q="", limit=100, offset=0, user={"workspace": "ws1"}, db=db))
        self.assertEqual([lead["name"] for lead in res["leads"]], ["Arjun Mehta", "Priya Shah"])

    def test_search_filters(self):
        db = _FakeDb(chats=self._rows())
        res = _run(leads(user_id="ws1", q="pricing", limit=100, offset=0, user={"workspace": "ws1"}, db=db))
        self.assertEqual([lead["name"] for lead in res["leads"]], ["Arjun Mehta"])
        res = _run(leads(user_id="ws1", q="priya@example.com", limit=100, offset=0, user={"workspace": "ws1"}, db=db))
        self.assertEqual([lead["name"] for lead in res["leads"]], ["Priya Shah"])


if __name__ == "__main__":
    unittest.main()
