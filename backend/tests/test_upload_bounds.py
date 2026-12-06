"""Issue #23 tests: uploads are bounded before expensive work - the size
cap is enforced while reading, the page cap is checked before any page
is parsed, and parsing runs off the event loop.

Run from backend/: python -m unittest tests.test_upload_bounds -v
No Supabase, no network - the PDF reader and the upload file are stubbed.
"""
import asyncio
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi import HTTPException

from app.api.routes import _read_upload_capped
from app.services.pdf import PdfTooManyPagesError, extract_pdf_text_and_page_count


class _FakePage:
    def __init__(self, calls):
        self._calls = calls

    def extract_text(self):
        self._calls.append(1)
        return "text"


class _FakeReader:
    def __init__(self, page_count, calls):
        self.pages = [_FakePage(calls) for _ in range(page_count)]


class _FakeUpload:
    def __init__(self, chunks):
        self._chunks = list(chunks)
        self.read_calls = 0

    async def read(self, size):
        self.read_calls += 1
        return self._chunks.pop(0) if self._chunks else b""


class TestPdfPageCap(unittest.TestCase):
    def test_page_cap_checked_before_any_extraction(self):
        calls = []
        with patch("app.services.pdf.PdfReader", lambda data: _FakeReader(250, calls)):
            with self.assertRaises(PdfTooManyPagesError) as ctx:
                extract_pdf_text_and_page_count(b"fake-pdf", max_pages=200)
        self.assertIn("250 pages", str(ctx.exception))
        # No page was parsed at all - the rejection cost nothing.
        self.assertEqual(calls, [])

    def test_under_cap_still_extracts_with_coverage(self):
        calls = []
        with patch("app.services.pdf.PdfReader", lambda data: _FakeReader(2, calls)):
            text, total_pages, extracted_pages = extract_pdf_text_and_page_count(b"fake-pdf", max_pages=200)
        self.assertEqual((total_pages, extracted_pages), (2, 2))
        self.assertEqual(len(calls), 2)
        self.assertIn("text", text)


class TestCappedRead(unittest.TestCase):
    def test_oversized_upload_rejected_before_full_read(self):
        chunks = [b"x" * 1_048_576 for _ in range(5)]
        upload = _FakeUpload(chunks)
        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(_read_upload_capped(upload, 3_000_000))
        self.assertEqual(ctx.exception.status_code, 413)
        # Stopped as soon as the cap was crossed: 3 reads, not 5.
        # (3 x 1,048,576 = 3,145,728 > 3,000,000.)
        self.assertEqual(upload.read_calls, 3)

    def test_under_cap_returns_joined_bytes(self):
        upload = _FakeUpload([b"ab", b"cd", b"ef"])
        result = asyncio.run(_read_upload_capped(upload, 3_000_000))
        self.assertEqual(result, b"abcdef")
        self.assertEqual(upload.read_calls, 4)  # 3 chunks + final empty read


if __name__ == "__main__":
    unittest.main()
