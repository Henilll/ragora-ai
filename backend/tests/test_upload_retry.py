"""Issue #9 tests: a document stuck in processing can be re-embedded.

Run from backend/: python -m unittest tests.test_upload_retry -v
No Supabase, no network - DatabaseService._request and the retry
endpoint's dependencies are mocked.
"""
import asyncio
import sys
import unittest
from pathlib import Path

from fastapi import BackgroundTasks, HTTPException

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.routes import retry_document_embedding
from app.core.config import Settings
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


class TestCreateStoresText(unittest.TestCase):
    def test_extracted_text_saved_on_create(self):
        db = DatabaseService(_settings())
        captured = {}

        async def fake_request(method, path, **kwargs):
            captured.update(kwargs.get("json") or {})
            return _FakeResponse([{"id": "d1"}])

        db._request = fake_request
        asyncio.run(db.create_document("ws", "f.pdf", "abc", "processing", "hello text"))
        self.assertEqual(captured.get("extracted_text"), "hello text")

    def test_create_falls_back_when_column_missing(self):
        db = DatabaseService(_settings())
        calls = []

        async def fake_request(method, path, **kwargs):
            calls.append(kwargs.get("json") or {})
            if len(calls) == 1:
                raise ExternalServiceError("Supabase", 400, "Could not find the 'extracted_text' column")
            return _FakeResponse([{"id": "d1"}])

        db._request = fake_request
        asyncio.run(db.create_document("ws", "f.pdf", "abc", "processing", "hello text"))
        self.assertEqual(len(calls), 2)
        self.assertNotIn("extracted_text", calls[1])


class _StubDb:
    def __init__(self, doc):
        self.doc = doc
        self.deleted = []
        self.statuses = []

    async def get_document(self, user_id, document_id):
        return self.doc

    async def delete_document_chunks(self, document_id):
        self.deleted.append(document_id)

    async def update_document_status(self, document_id, status):
        self.statuses.append((document_id, status))


class TestRetryEndpoint(unittest.TestCase):
    def _call(self, doc):
        db = _StubDb(doc)
        tasks = BackgroundTasks()
        result = asyncio.run(
            retry_document_embedding(
                "d1",
                background_tasks=tasks,
                user={"workspace": "ws"},
                settings=_settings(),
                db=db,
                embeddings=object(),
            )
        )
        return result, tasks, db

    def test_ready_doc_is_409(self):
        with self.assertRaises(HTTPException) as ctx:
            self._call({"id": "d1", "file_name": "f.pdf", "status": "ready", "extracted_text": "text"})
        self.assertEqual(ctx.exception.status_code, 409)

    def test_missing_doc_is_404(self):
        with self.assertRaises(HTTPException) as ctx:
            self._call(None)
        self.assertEqual(ctx.exception.status_code, 404)

    def test_no_stored_text_is_409(self):
        with self.assertRaises(HTTPException) as ctx:
            self._call({"id": "d1", "file_name": "f.pdf", "status": "failed", "extracted_text": None})
        self.assertEqual(ctx.exception.status_code, 409)

    def test_stuck_doc_requeues_embedding(self):
        text = "word " * 500
        result, tasks, db = self._call({"id": "d1", "file_name": "f.pdf", "status": "failed", "extracted_text": text})
        self.assertEqual(result.status, "processing")
        self.assertGreater(result.chunk_count, 0)
        self.assertEqual(len(tasks.tasks), 1)
        self.assertEqual(db.deleted, ["d1"])
        self.assertEqual(db.statuses, [("d1", "processing")])


if __name__ == "__main__":
    unittest.main()
