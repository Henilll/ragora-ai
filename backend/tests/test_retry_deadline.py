"""Issue #10 tests: retry loops must have a total deadline.

Run from backend/: python -m unittest tests.test_retry_deadline -v
No Supabase, no LLM, no network - httpx.MockTransport fakes the providers.
"""
import asyncio
import sys
import time
import unittest
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import Settings
from app.services.embeddings import EmbeddingService
from app.services.errors import ExternalServiceError
from app.services.llm import LLMService, _FirstTokenTimeout, _aiter_first_token_timeout


def _settings(**over):
    return Settings(
        supabase_url="https://x.supabase.co",
        supabase_service_role_key="k",
        groq_api_key="g",
        jwt_secret="s",
        **over,
    )


def _gemini_ok(request):
    return httpx.Response(200, json={"embeddings": [{"values": [0.1] * 768}]})


def _gemini_429(request):
    return httpx.Response(429, json={"error": {"message": "rate limited"}})


def _groq_ok(request):
    return httpx.Response(200, json={"choices": [{"message": {"content": "hi"}}]})


class TestEmbeddingDeadline(unittest.TestCase):
    def test_429_fails_within_budget(self):
        svc = EmbeddingService(_settings(gemini_api_key="test-key", embedding_batch_timeout_seconds=1))
        svc._client = httpx.AsyncClient(trust_env=False, transport=httpx.MockTransport(_gemini_429), base_url="https://generativelanguage.googleapis.com/v1beta")
        start = time.monotonic()
        with self.assertRaises(ExternalServiceError):
            asyncio.run(svc.embed_texts(["hello world"]))
        self.assertLess(time.monotonic() - start, 5)

    def test_happy_path_still_works(self):
        svc = EmbeddingService(_settings(gemini_api_key="test-key"))
        svc._client = httpx.AsyncClient(trust_env=False, transport=httpx.MockTransport(_gemini_ok), base_url="https://generativelanguage.googleapis.com/v1beta")
        out = asyncio.run(svc.embed_texts(["hello world"]))
        self.assertEqual(len(out), 1)
        self.assertEqual(len(out[0]), 768)


class TestLLMDeadline(unittest.TestCase):
    def test_hanging_request_fails_within_budget(self):
        async def hang(request):
            await asyncio.sleep(10)
            return httpx.Response(429, json={"error": {"message": "slow"}})

        svc = LLMService(_settings(llm_total_timeout_seconds=1))
        svc._client = httpx.AsyncClient(trust_env=False, transport=httpx.MockTransport(hang), base_url="https://api.groq.com/openai/v1")
        start = time.monotonic()
        with self.assertRaises(ExternalServiceError):
            asyncio.run(svc.answer_with_messages([{"role": "user", "content": "hi"}]))
        self.assertLess(time.monotonic() - start, 5)

    def test_happy_path_still_works(self):
        svc = LLMService(_settings())
        svc._client = httpx.AsyncClient(trust_env=False, transport=httpx.MockTransport(_groq_ok), base_url="https://api.groq.com/openai/v1")
        self.assertEqual(asyncio.run(svc.answer_with_messages([{"role": "user", "content": "hi"}])), "hi")


class TestFirstTokenTimeout(unittest.TestCase):
    def test_slow_first_line_raises(self):
        async def slow():
            await asyncio.sleep(5)
            yield "data: x"

        async def collect():
            out = []
            async for line in _aiter_first_token_timeout(slow(), 0.2):
                out.append(line)
            return out

        with self.assertRaises(_FirstTokenTimeout):
            asyncio.run(collect())

    def test_fast_lines_pass_through(self):
        async def fast():
            yield "data: one"
            yield "data: two"

        async def collect():
            out = []
            async for line in _aiter_first_token_timeout(fast(), 5):
                out.append(line)
            return out

        self.assertEqual(asyncio.run(collect()), ["data: one", "data: two"])

    def test_stalled_stream_fails_fast(self):
        class StalledStream(httpx.AsyncByteStream):
            async def __aiter__(self):
                await asyncio.sleep(30)
                yield b'data: {"choices": [{"delta": {"content": "hi"}}]}\n\n'

        def handler(request):
            return httpx.Response(200, stream=StalledStream())

        svc = LLMService(_settings(llm_first_token_timeout_seconds=1, llm_stream_timeout_seconds=10))
        svc._client = httpx.AsyncClient(trust_env=False, transport=httpx.MockTransport(handler), base_url="https://api.groq.com/openai/v1")

        async def collect():
            out = []
            async for token in svc.stream_with_messages([{"role": "user", "content": "hi"}]):
                out.append(token)
            return out

        start = time.monotonic()
        with self.assertRaises(ExternalServiceError):
            asyncio.run(collect())
        self.assertLess(time.monotonic() - start, 8)


if __name__ == "__main__":
    unittest.main()
