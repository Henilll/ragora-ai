"""Issue #18 tests: a failed document stores its reason, and a document
going back to processing clears the stale reason.

Run from backend/: python -m unittest tests.test_document_last_error -v
No Supabase, no network - DatabaseService._request and the background
embedding task's dependencies are stubbed.
"""
import asyncio
import sys
import unittest
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.routes import _process_upload_chunks
from app.core.config import Settings
from app.models.schemas import DocumentItem
from app.services.db import DatabaseService
from app.services.errors import ExternalServiceError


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


class _StubDb:
    def __init__(self):
        self.status_calls = []

    async def update_document_status(self, document_id, status, last_error=None):
        self.status_calls.append({"document_id": document_id, "status": status, "last_error": last_error})

    async def insert_chunks(self, **kwargs):
        return None

    async def update_document_chunk_count(self, **kwargs):
        return None


class _FailingEmbeddings:
    async def embed_texts(self, chunks):
        raise RuntimeError("Gemini: billing_no_api_budget_configured")


class TestUpdateDocumentStatus(unittest.TestCase):
    def test_failed_status_stores_reason(self):
        db = DatabaseService(_settings())
        captured = {}

        async def fake_request(method, path, **kwargs):
            captured.update(kwargs.get("json") or {})
            return _FakeResponse(None)

        db._request = fake_request
        asyncio.run(db.update_document_status("d1", "failed", last_error="Gemini: billing_no_api_budget_configured"))
        self.assertEqual(captured.get("status"), "failed")
        self.assertEqual(captured.get("last_error"), "Gemini: billing_no_api_budget_configured")

    def test_processing_clears_stale_reason(self):
        db = DatabaseService(_settings())
        captured = {}

        async def fake_request(method, path, **kwargs):
            captured.update(kwargs.get("json") or {})
            return _FakeResponse(None)

        db._request = fake_request
        asyncio.run(db.update_document_status("d1", "processing"))
        self.assertEqual(captured.get("status"), "processing")
        self.assertEqual(captured.get("last_error"), "")

    def test_reason_truncated_to_500_chars(self):
        db = DatabaseService(_settings())
        captured = {}

        async def fake_request(method, path, **kwargs):
            captured.update(kwargs.get("json") or {})
            return _FakeResponse(None)

        db._request = fake_request
        asyncio.run(db.update_document_status("d1", "failed", last_error="x" * 600))
        self.assertEqual(len(captured.get("last_error")), 500)

    def test_falls_back_when_column_missing(self):
        db = DatabaseService(_settings())
        calls = []

        async def fake_request(method, path, **kwargs):
            calls.append(kwargs.get("json") or {})
            if len(calls) == 1:
                raise ExternalServiceError("Supabase", 400, "Could not find the 'last_error' column")
            return _FakeResponse(None)

        db._request = fake_request
        asyncio.run(db.update_document_status("d1", "failed", last_error="boom"))
        self.assertEqual(len(calls), 2)
        self.assertEqual(calls[1], {"status": "failed"})


class TestBackgroundFailureReason(unittest.TestCase):
    def test_background_embedding_failure_records_reason(self):
        db = _StubDb()
        asyncio.run(
            _process_upload_chunks(db, _FailingEmbeddings(), _settings(), "ws", "d1", ["hello"])
        )
        self.assertEqual(len(db.status_calls), 1)
        call = db.status_calls[0]
        self.assertEqual(call["status"], "failed")
        self.assertIn("billing_no_api_budget_configured", call["last_error"])


class TestDocumentItemSchema(unittest.TestCase):
    def test_last_error_parsed_and_defaults_empty(self):
        row = {
            "id": "d1",
            "user_id": "ws",
            "file_name": "f.pdf",
            "file_hash": "abc",
            "status": "failed",
            "chunk_count": 0,
            "created_at": datetime(2026, 12, 5, 0, 0, 0),
            "last_error": "Gemini: billing_no_api_budget_configured",
        }
        item = DocumentItem(**row)
        self.assertEqual(item.last_error, "Gemini: billing_no_api_budget_configured")
        row.pop("last_error")
        self.assertEqual(DocumentItem(**row).last_error, "")


if __name__ == "__main__":
    unittest.main()
