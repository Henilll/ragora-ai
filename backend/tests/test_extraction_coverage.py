"""Issue #21 tests: extraction coverage is counted at upload, stored on
the document, and survives a missing migration.

Run from backend/: python -m unittest tests.test_extraction_coverage -v
No Supabase, no network - the PDF reader and DatabaseService._request
are stubbed.
"""
import asyncio
import sys
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import Settings
from app.models.schemas import DocumentItem
from app.services.db import DatabaseService
from app.services.errors import ExternalServiceError
from app.services.pdf import extract_pdf_text_and_page_count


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


class _FakePage:
    def __init__(self, text):
        self._text = text

    def extract_text(self):
        return self._text


class _FakeReader:
    def __init__(self, file_bytes):
        self.pages = [_FakePage("Some text"), _FakePage(""), _FakePage("   "), _FakePage("More text")]


class TestPdfCoverage(unittest.TestCase):
    def test_counts_pages_with_text(self):
        with patch("app.services.pdf.PdfReader", _FakeReader):
            text, total_pages, extracted_pages = extract_pdf_text_and_page_count(b"fake-pdf")
        self.assertEqual(total_pages, 4)
        self.assertEqual(extracted_pages, 2)
        self.assertIn("Some text", text)
        self.assertIn("More text", text)

    def test_fully_scanned_pdf_has_zero_coverage(self):
        class _ScannedReader:
            def __init__(self, file_bytes):
                self.pages = [_FakePage(""), _FakePage(None)]

        with patch("app.services.pdf.PdfReader", _ScannedReader):
            text, total_pages, extracted_pages = extract_pdf_text_and_page_count(b"fake-pdf")
        self.assertEqual(total_pages, 2)
        self.assertEqual(extracted_pages, 0)
        self.assertEqual(text, "")


class TestCreateStoresCoverage(unittest.TestCase):
    def test_coverage_saved_on_create(self):
        db = DatabaseService(_settings())
        captured = {}

        async def fake_request(method, path, **kwargs):
            captured.update(kwargs.get("json") or {})
            return _FakeResponse([{"id": "d1"}])

        db._request = fake_request
        asyncio.run(db.create_document("ws", "f.pdf", "abc", "processing", "hello text", extracted_pages=1, total_pages=200))
        self.assertEqual(captured.get("extracted_pages"), 1)
        self.assertEqual(captured.get("total_pages"), 200)

    def test_falls_back_when_coverage_columns_missing(self):
        db = DatabaseService(_settings())
        calls = []

        async def fake_request(method, path, **kwargs):
            calls.append(kwargs.get("json") or {})
            if len(calls) == 1:
                raise ExternalServiceError("Supabase", 400, "Could not find the 'extracted_pages' column")
            return _FakeResponse([{"id": "d1"}])

        db._request = fake_request
        asyncio.run(db.create_document("ws", "f.pdf", "abc", "processing", "hello text", extracted_pages=1, total_pages=200))
        self.assertEqual(len(calls), 2)
        self.assertNotIn("extracted_pages", calls[1])
        self.assertNotIn("total_pages", calls[1])

    def test_update_coverage_swallows_missing_column(self):
        db = DatabaseService(_settings())

        async def fake_request(method, path, **kwargs):
            raise ExternalServiceError("Supabase", 400, "Could not find the 'extracted_pages' column")

        db._request = fake_request
        # Must not raise: coverage is informational.
        asyncio.run(db.update_document_coverage("d1", 1, 200))


class TestDocumentItemSchema(unittest.TestCase):
    def test_coverage_parsed_and_defaults_zero(self):
        row = {
            "id": "d1",
            "user_id": "ws",
            "file_name": "f.pdf",
            "file_hash": "abc",
            "status": "ready",
            "chunk_count": 3,
            "created_at": datetime(2026, 12, 6, 0, 0, 0),
            "extracted_pages": 1,
            "total_pages": 200,
        }
        item = DocumentItem(**row)
        self.assertEqual(item.extracted_pages, 1)
        self.assertEqual(item.total_pages, 200)
        row.pop("extracted_pages")
        row.pop("total_pages")
        item = DocumentItem(**row)
        self.assertEqual(item.extracted_pages, 0)
        self.assertEqual(item.total_pages, 0)


if __name__ == "__main__":
    unittest.main()
