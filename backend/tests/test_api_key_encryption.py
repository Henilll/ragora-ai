"""Issue #7 tests: provider API keys are encrypted at rest.

Run from backend/: python -m unittest tests.test_api_key_encryption -v
No Supabase, no network - DatabaseService._request is mocked.
"""
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import AsyncMock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from cryptography.fernet import Fernet

from app.core.config import Settings
from app.services.db import DatabaseService
from app.services.key_crypto import (
    decrypt_api_key,
    encrypt_api_key,
    reset_cipher_cache,
)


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


class TestKeyCrypto(unittest.TestCase):
    def setUp(self):
        self._old = os.environ.get("API_KEY_ENCRYPTION_KEY")
        os.environ["API_KEY_ENCRYPTION_KEY"] = Fernet.generate_key().decode()
        reset_cipher_cache()

    def tearDown(self):
        if self._old is None:
            os.environ.pop("API_KEY_ENCRYPTION_KEY", None)
        else:
            os.environ["API_KEY_ENCRYPTION_KEY"] = self._old
        reset_cipher_cache()

    def test_roundtrip(self):
        token = encrypt_api_key("sk-secret-123")
        self.assertTrue(token.startswith("gAAAAA"))
        self.assertNotEqual(token, "sk-secret-123")
        self.assertEqual(decrypt_api_key(token), "sk-secret-123")

    def test_legacy_plaintext_passes_through(self):
        self.assertEqual(decrypt_api_key("sk-plain-legacy"), "sk-plain-legacy")

    def test_no_key_configured_is_noop(self):
        os.environ.pop("API_KEY_ENCRYPTION_KEY", None)
        reset_cipher_cache()
        self.assertEqual(encrypt_api_key("sk-plain"), "sk-plain")
        self.assertEqual(decrypt_api_key("sk-plain"), "sk-plain")


class TestDbKeyEncryption(unittest.TestCase):
    def setUp(self):
        self._old = os.environ.get("API_KEY_ENCRYPTION_KEY")
        os.environ["API_KEY_ENCRYPTION_KEY"] = Fernet.generate_key().decode()
        reset_cipher_cache()

    def tearDown(self):
        if self._old is None:
            os.environ.pop("API_KEY_ENCRYPTION_KEY", None)
        else:
            os.environ["API_KEY_ENCRYPTION_KEY"] = self._old
        reset_cipher_cache()

    def test_create_encrypts_before_write(self):
        import asyncio

        db = DatabaseService(_settings())
        captured = {}

        async def fake_request(method, path, **kwargs):
            captured.update(kwargs.get("json") or {})
            return _FakeResponse([{"id": "k1", "service": "groq", "key_value": captured.get("key_value", "")}])

        db._request = fake_request
        row = asyncio.run(db.create_api_key({"service": "groq", "name": "n", "key_value": "sk-live-1"}))
        self.assertTrue(captured["key_value"].startswith("gAAAAA"))
        self.assertNotIn("sk-live-1", captured["key_value"])
        # Returned to the caller masked, never the raw value.
        self.assertNotIn("sk-live-1", row["key_value"])

    def test_choose_returns_decrypted_value_but_caches_ciphertext(self):
        import asyncio

        db = DatabaseService(_settings())
        stored = encrypt_api_key("sk-live-2")
        rows = [{"id": "k1", "service": "groq", "key_value": stored, "weight": 1, "usage_count": 0, "failure_count": 0}]

        async def fake_request(method, path, **kwargs):
            return _FakeResponse(rows)

        db._request = fake_request
        chosen = asyncio.run(db.choose_api_key("groq"))
        self.assertEqual(chosen["key_value"], "sk-live-2")
        cached = db._api_key_cache["groq"][1]
        self.assertEqual(cached[0]["key_value"], stored)


if __name__ == "__main__":
    unittest.main()
