"""Issue #13 tests: the client IP must not come from X-Forwarded-For, and the
optional shared Redis ceiling must deny when its counter passes the limit.

No network: the Redis client is faked, and the in-memory window is reset
between tests.
"""
import os
import unittest
from unittest import mock

from fastapi import HTTPException, Request

from app.services import rate_limit
from app.services.rate_limit import (
    _client_ip,
    check_rate_limit,
    rate_limit_ip,
    reset_rate_limits,
)


def _request(headers=None, client_host="203.0.113.7"):
    raw = [(k.lower().encode(), v.encode()) for k, v in (headers or {}).items()]
    scope = {
        "type": "http",
        "method": "GET",
        "path": "/",
        "headers": raw,
        "client": (client_host, 5000),
    }
    return Request(scope)


class _FakeResp:
    def __init__(self, result):
        self._result = result

    def json(self):
        return {"result": self._result}

    def raise_for_status(self):
        return None


class _FakeRedis:
    """Stands in for the Upstash REST client. incr returns a fixed count."""

    def __init__(self, count=1):
        self.count = count
        self.expire_calls = []

    def post(self, url, headers=None):
        if "/incr/" in url:
            return _FakeResp(self.count)
        if "/expire/" in url:
            self.expire_calls.append(url)
            return _FakeResp(1)
        raise AssertionError(f"unexpected url {url}")


class TestClientIp(unittest.TestCase):
    def test_x_forwarded_for_is_ignored(self):
        req = _request({"x-forwarded-for": "1.2.3.4, 5.6.7.8"})
        self.assertEqual(_client_ip(req), "203.0.113.7")

    def test_x_real_ip_wins_over_xff_and_socket(self):
        req = _request({"x-real-ip": "198.51.100.9", "x-forwarded-for": "1.2.3.4"})
        self.assertEqual(_client_ip(req), "198.51.100.9")

    def test_no_headers_falls_back_to_socket(self):
        self.assertEqual(_client_ip(_request()), "203.0.113.7")

    def test_rotating_xff_shares_one_bucket(self):
        # Acceptance: 11 rapid attempts from one real client with rotating
        # X-Forwarded-For values still hit 429 on the 11th.
        reset_rate_limits()
        for i in range(10):
            req = _request(
                {"x-real-ip": "198.51.100.9", "x-forwarded-for": f"10.0.0.{i}"}
            )
            rate_limit_ip(req, "auth-login", limit=10, window_seconds=60)
        req = _request({"x-real-ip": "198.51.100.9", "x-forwarded-for": "10.9.9.9"})
        with self.assertRaises(HTTPException) as ctx:
            rate_limit_ip(req, "auth-login", limit=10, window_seconds=60)
        self.assertEqual(ctx.exception.status_code, 429)


class TestRedisCeiling(unittest.TestCase):
    def setUp(self):
        reset_rate_limits()
        self._env = mock.patch.dict(
            os.environ,
            {
                "UPSTASH_REDIS_REST_URL": "https://example.upstash.io",
                "UPSTASH_REDIS_REST_TOKEN": "token",
            },
        )
        self._env.start()

    def tearDown(self):
        self._env.stop()
        reset_rate_limits()

    def test_redis_counter_over_limit_denies(self):
        fake = _FakeRedis(count=11)
        with mock.patch.object(rate_limit, "_get_redis_client", return_value=fake):
            with self.assertRaises(HTTPException) as ctx:
                check_rate_limit(_request(), "auth-login", "198.51.100.9", limit=10, window_seconds=60)
        self.assertEqual(ctx.exception.status_code, 429)
        self.assertIn("Retry-After", ctx.exception.headers)

    def test_redis_counter_under_limit_allows_and_sets_expiry(self):
        fake = _FakeRedis(count=1)
        with mock.patch.object(rate_limit, "_get_redis_client", return_value=fake):
            check_rate_limit(_request(), "auth-login", "198.51.100.9", limit=10, window_seconds=60)
        self.assertEqual(len(fake.expire_calls), 1)

    def test_redis_error_fails_open_to_memory(self):
        class _Broken:
            def post(self, url, headers=None):
                raise ConnectionError("redis down")

        with mock.patch.object(rate_limit, "_get_redis_client", return_value=_Broken()):
            for _ in range(10):
                check_rate_limit(_request(), "auth-login", "198.51.100.9", limit=10, window_seconds=60)
            with self.assertRaises(HTTPException) as ctx:
                check_rate_limit(_request(), "auth-login", "198.51.100.9", limit=10, window_seconds=60)
        self.assertEqual(ctx.exception.status_code, 429)

    def test_no_redis_config_means_memory_only(self):
        with mock.patch.dict(os.environ, {}, clear=False):
            os.environ.pop("UPSTASH_REDIS_REST_URL", None)
            os.environ.pop("UPSTASH_REDIS_REST_TOKEN", None)
            for _ in range(10):
                check_rate_limit(_request(), "auth-login", "198.51.100.9", limit=10, window_seconds=60)
            with self.assertRaises(HTTPException) as ctx:
                check_rate_limit(_request(), "auth-login", "198.51.100.9", limit=10, window_seconds=60)
        self.assertEqual(ctx.exception.status_code, 429)


if __name__ == "__main__":
    unittest.main()
