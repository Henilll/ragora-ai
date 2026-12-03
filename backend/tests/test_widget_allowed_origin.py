"""Issue #12 tests: widget allowlists are enforced on every public endpoint.

Run from backend/: python -m unittest tests.test_widget_allowed_origin -v
No Supabase, no network - the widget lookup is mocked.
"""
import asyncio
import sys
import unittest
from pathlib import Path

from fastapi import HTTPException, Request

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.routes import _allowed_origin, public_widget_config
from app.services.rate_limit import reset_rate_limits


def _request(headers=None):
    raw = [(k.lower().encode(), v.encode()) for k, v in (headers or {}).items()]
    return Request({"type": "http", "method": "GET", "path": "/config", "headers": raw, "client": ("127.0.0.1", 5000)})


_WIDGET = {
    "widget_id": "w1",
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
}


class TestAllowedOrigin(unittest.TestCase):
    def test_empty_list_is_open(self):
        self.assertTrue(_allowed_origin({"allowed_domains": []}, _request()))

    def test_list_set_no_origin_is_denied(self):
        self.assertFalse(_allowed_origin({"allowed_domains": ["acme.example"]}, _request()))

    def test_list_set_unparseable_origin_is_denied(self):
        self.assertFalse(_allowed_origin({"allowed_domains": ["acme.example"]}, _request({"origin": "::::"})))

    def test_list_set_listed_domain_allowed(self):
        self.assertTrue(_allowed_origin({"allowed_domains": ["acme.example"]}, _request({"origin": "https://acme.example"})))

    def test_list_set_subdomain_allowed(self):
        self.assertTrue(_allowed_origin({"allowed_domains": ["acme.example"]}, _request({"referer": "https://shop.acme.example/page"})))

    def test_list_set_unlisted_domain_denied(self):
        self.assertFalse(_allowed_origin({"allowed_domains": ["acme.example"]}, _request({"origin": "https://evil.example"})))


class _StubDb:
    def __init__(self, widget):
        self.widget = widget

    async def get_widget_any(self, widget_id):
        return self.widget


class TestPublicConfigGate(unittest.TestCase):
    def setUp(self):
        reset_rate_limits()

    def _call(self, widget, headers=None):
        return asyncio.run(public_widget_config("w1", _request(headers), _StubDb(widget)))

    def test_config_denied_without_origin_when_list_set(self):
        widget = {**_WIDGET, "allowed_domains": ["acme.example"]}
        with self.assertRaises(HTTPException) as ctx:
            self._call(widget)
        self.assertEqual(ctx.exception.status_code, 403)

    def test_config_denied_from_unlisted_domain(self):
        widget = {**_WIDGET, "allowed_domains": ["acme.example"]}
        with self.assertRaises(HTTPException) as ctx:
            self._call(widget, {"origin": "https://evil.example"})
        self.assertEqual(ctx.exception.status_code, 403)

    def test_config_allowed_from_listed_domain(self):
        widget = {**_WIDGET, "allowed_domains": ["acme.example"]}
        result = self._call(widget, {"origin": "https://acme.example"})
        self.assertEqual(result["company_email"], "hi@acme.example")

    def test_config_open_when_no_list(self):
        widget = {**_WIDGET, "allowed_domains": []}
        result = self._call(widget)
        self.assertEqual(result["widget_id"], "w1")


if __name__ == "__main__":
    unittest.main()
