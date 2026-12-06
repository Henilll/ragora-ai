"""Issue #25 tests: deleting a workspace leaves zero rows behind, and
the widget FK migration cascades widget-owned rows.

Run from backend/: python -m unittest tests.test_delete_user -v
No Supabase, no network - DatabaseService._request is stubbed.
"""
import asyncio
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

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


class TestDeleteUser(unittest.TestCase):
    def test_deletes_in_dependency_order_and_leaves_nothing(self):
        db = DatabaseService(_settings())
        calls = []

        async def fake_request(method, path, **kwargs):
            calls.append((method, path, (kwargs.get("params") or {})))
            return _FakeResponse([])

        db._request = fake_request
        asyncio.run(db.delete_user("henilbhavsar164"))
        self.assertEqual(
            [path for _, path, _ in calls],
            [
                "document_chunks",
                "widget_feedback",
                "widget_visits",
                "widget_chats",
                "documents",
                "chats",
                "chat_widgets",
                "users",
            ],
        )
        for _, _, params in calls:
            self.assertTrue(list(params.values())[0].startswith("eq.henilbhavsar164"))
        # The users row goes last, after every child table.
        self.assertEqual(calls[-1][1], "users")
        self.assertEqual(calls[-1][2], {"workspace": "eq.henilbhavsar164"})

    def test_shared_tables_are_untouched(self):
        db = DatabaseService(_settings())
        calls = []

        async def fake_request(method, path, **kwargs):
            calls.append(path)
            return _FakeResponse([])

        db._request = fake_request
        asyncio.run(db.delete_user("henilbhavsar164"))
        # api_keys are a shared pool with no user column; sessions and
        # verifications cascade from users(id) automatically.
        self.assertNotIn("api_keys", calls)
        self.assertNotIn("refresh_sessions", calls)
        self.assertNotIn("email_verifications", calls)


class TestWidgetFkMigration(unittest.TestCase):
    def test_migration_adds_cascades_and_cleans_orphans(self):
        sql = (Path(__file__).resolve().parents[2] / "supabase" / "widget_fk_migration.sql").read_text()
        for table in ("widget_chats", "widget_feedback", "widget_visits"):
            self.assertIn(f"{table}_widget_id_fkey", sql)
            self.assertIn(f"delete from public.{table} where widget_id not in", sql)
        self.assertIn("on delete cascade", sql)
        self.assertIn("references public.chat_widgets (widget_id)", sql)


if __name__ == "__main__":
    unittest.main()
