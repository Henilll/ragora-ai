"""Issue #11 tests: Google sign-in requires a verified email and never
overwrites a different linked Google account.

Run from backend/: python -m unittest tests.test_google_auth_gate -v
No Google, no Supabase, no network - tokeninfo and the DB are mocked.
"""
import asyncio
import sys
import time
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

import httpx
from fastapi import Request

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api import routes as routes_module
from app.core.config import Settings
from app.models.schemas import GoogleAuthRequest
from app.services import auth as auth_module
from app.services.rate_limit import reset_rate_limits


def _settings():
    return Settings(
        supabase_url="https://x.supabase.co",
        supabase_service_role_key="k",
        groq_api_key="g",
        jwt_secret="s",
        google_client_id="test-client-id",
    )


def _tokeninfo_payload(**over):
    payload = {
        "aud": "test-client-id",
        "iss": "https://accounts.google.com",
        "exp": str(int(time.time()) + 3600),
        "email": "henil@example.com",
        "email_verified": "true",
        "name": "Henil",
        "picture": "https://example.com/pic.png",
        "sub": "google-sub-1",
    }
    payload.update(over)
    return payload


class TestVerifyGoogleToken(unittest.TestCase):
    def _verify(self, payload):
        def handler(request):
            return httpx.Response(200, json=payload)

        real_client = httpx.AsyncClient
        factory = lambda *a, **k: real_client(transport=httpx.MockTransport(handler), trust_env=False)
        with patch.object(auth_module.httpx, "AsyncClient", factory):
            return asyncio.run(auth_module.verify_google_id_token("tok", _settings()))

    def test_good_token(self):
        profile = self._verify(_tokeninfo_payload())
        self.assertEqual(profile["email"], "henil@example.com")
        self.assertTrue(profile["email_verified"])
        self.assertEqual(profile["google_sub"], "google-sub-1")

    def test_expired_token_rejected(self):
        with self.assertRaises(Exception) as ctx:
            self._verify(_tokeninfo_payload(exp=str(int(time.time()) - 10)))
        self.assertIn("expired", str(ctx.exception))

    def test_wrong_issuer_rejected(self):
        with self.assertRaises(Exception):
            self._verify(_tokeninfo_payload(iss="https://evil.example.com"))

    def test_unverified_email_reported_not_rejected_here(self):
        profile = self._verify(_tokeninfo_payload(email_verified="false"))
        self.assertFalse(profile["email_verified"])


class _StubDb:
    def __init__(self, user):
        self.user = user
        self.updated = None
        self.created = None

    async def get_user_by_email(self, email):
        return self.user

    async def update_user(self, user_id, payload):
        self.updated = payload
        return {**(self.user or {}), **payload}

    async def create_user(self, **kwargs):
        self.created = kwargs
        return {"id": "u1", **kwargs}


class TestGoogleAuthEndpoint(unittest.TestCase):
    def setUp(self):
        reset_rate_limits()

    def _request(self):
        return Request({"type": "http", "method": "POST", "path": "/auth/google", "headers": [], "client": ("127.0.0.1", 5000)})

    def _call(self, profile, user):
        db = _StubDb(user)
        with (
            patch.object(routes_module, "verify_google_id_token", AsyncMock(return_value=profile)),
            patch.object(routes_module, "_issue_session", AsyncMock(return_value="SESSION")),
        ):
            result = asyncio.run(
                routes_module.google_auth(
                    GoogleAuthRequest(id_token="x" * 25),
                    request=self._request(),
                    settings=_settings(),
                    db=db,
                )
            )
        return result, db

    def _profile(self, **over):
        profile = {"email": "henil@example.com", "name": "Henil", "avatar_url": "", "email_verified": True, "google_sub": "google-sub-1"}
        profile.update(over)
        return profile

    def test_unverified_google_email_is_403(self):
        with self.assertRaises(Exception) as ctx:
            self._call(self._profile(email_verified=False), None)
        self.assertIn("403", str(ctx.exception))

    def test_different_linked_google_account_is_409(self):
        user = {"id": "u1", "email": "henil@example.com", "provider": "google", "google_sub": "google-sub-OTHER"}
        with self.assertRaises(Exception) as ctx:
            self._call(self._profile(), user)
        self.assertIn("409", str(ctx.exception))

    def test_email_account_links_without_changing_provider(self):
        user = {"id": "u1", "email": "henil@example.com", "provider": "email", "google_sub": ""}
        result, db = self._call(self._profile(), user)
        self.assertEqual(result, "SESSION")
        self.assertNotIn("provider", db.updated)
        self.assertEqual(db.updated["google_sub"], "google-sub-1")
        self.assertTrue(db.updated["email_verified"])

    def test_new_user_created_as_google(self):
        result, db = self._call(self._profile(), None)
        self.assertEqual(result, "SESSION")
        self.assertEqual(db.created["provider"], "google")


if __name__ == "__main__":
    unittest.main()
