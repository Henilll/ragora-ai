"""Issue #14 tests: widget regenerate must be limited per widget and per
visitor, as tightly as widget chat - not just per IP.

Calls the real widget_regenerate handler with mocked db/embeddings/llm.
No Supabase, no LLM, no network.
"""
import asyncio
import unittest
from types import SimpleNamespace

from fastapi import HTTPException, Request

from app.api.routes import widget_regenerate
from app.models.schemas import RegenerateRequest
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
    "collect_leads": False,
    "is_enabled": True,
    "allowed_domains": [],
    "fallback_message": "I do not know.",
}

_SETTINGS = SimpleNamespace(
    retrieval_match_count=12,
    retrieval_context_count=6,
    retrieval_min_similarity=0.22,
)


def _request(ip):
    scope = {
        "type": "http",
        "method": "POST",
        "path": "/widgets/w1/regenerate",
        "headers": [(b"x-real-ip", ip.encode())],
        "client": ("127.0.0.1", 5000),
    }
    return Request(scope)


class _FakeDb:
    async def get_widget_any(self, widget_id):
        return dict(_WIDGET)

    async def match_chunks(self, user_id, embedding, top_k):
        return []

    async def get_document_map(self, user_id):
        return {}

    async def get_widget_chats_for_visitor(self, widget_id, visitor_id, limit=20):
        return []

    async def insert_widget_chat(self, *args, **kwargs):
        return None


class _FakeEmbeddings:
    async def embed_query(self, text):
        return [0.0]


class _FakeLlm:
    async def answer_widget(self, context, question, widget, memory):
        return "An answer."


class TestRegenerateLimits(unittest.TestCase):
    def setUp(self):
        reset_rate_limits()

    def tearDown(self):
        reset_rate_limits()

    def _call(self, visitor_id, ip):
        return widget_regenerate(
            widget_id="w1",
            payload=RegenerateRequest(visitor_id=visitor_id, question="again?"),
            http_request=_request(ip),
            settings=_SETTINGS,
            db=_FakeDb(),
            embeddings=_FakeEmbeddings(),
            llm=_FakeLlm(),
        )

    def test_31st_regenerate_from_one_visitor_is_429(self):
        # Acceptance: a 31st regenerate in a minute from one visitor returns
        # 429. IPs rotate so the 20/min per-IP limit never trips first.
        async def run():
            for i in range(30):
                await self._call("v1", f"198.51.100.{i + 1}")
            with self.assertRaises(HTTPException) as ctx:
                await self._call("v1", "198.51.100.99")
            return ctx.exception

        exc = asyncio.run(run())
        self.assertEqual(exc.status_code, 429)
        self.assertIn("Retry-After", exc.headers)

    def test_301st_regenerate_on_one_widget_is_429(self):
        # Per-widget ceiling: 300/min across all visitors and IPs.
        async def run():
            for i in range(300):
                await self._call(f"v{i}", f"198.51.100.{(i % 250) + 1}")
            with self.assertRaises(HTTPException) as ctx:
                await self._call("v999", "198.51.100.250")
            return ctx.exception

        exc = asyncio.run(run())
        self.assertEqual(exc.status_code, 429)


if __name__ == "__main__":
    unittest.main()
