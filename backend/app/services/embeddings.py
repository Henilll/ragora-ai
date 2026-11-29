import asyncio
import os

import httpx

from app.core.config import Settings
from app.services.db import DatabaseService
from app.services.errors import ExternalServiceError

# Google Gemini, free tier, no card needed for the API key.
# gemini-embedding-001 outputs 3072-dim by default; outputDimensionality
# truncates it to 768-dim (Matryoshka). text-embedding-004 is no longer
# listed for this API version - it returns 404, verified live 2026-11-29.
# REST API: POST /v1beta/models/gemini-embedding-001:batchEmbedContents
# with header x-goog-api-key. Documents use RETRIEVAL_DOCUMENT,
# questions use RETRIEVAL_QUERY - mixing them hurts recall.
_GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta"
_GEMINI_MODEL = "models/gemini-embedding-001"
_EXPECTED_DIMENSION = 768


class EmbeddingService:
    def __init__(self, settings: Settings, db: DatabaseService | None = None) -> None:
        self._settings = settings
        self._db = db
        self._client = httpx.AsyncClient(
            base_url=_GEMINI_BASE_URL,
            timeout=60,
            # Ignore proxy env vars: a malformed NO_PROXY entry (e.g. a
            # bracketed IPv6 address) makes httpx fail at client creation.
            trust_env=False,
        )

    async def close(self) -> None:
        await self._client.aclose()

    def _resolve_api_key(self, key_row: dict | None) -> str:
        if key_row and key_row.get("key_value"):
            return str(key_row["key_value"])
        return (
            self._settings.gemini_api_key
            or os.environ.get("GOOGLE_API_KEY", "")
            or os.environ.get("GEMINI_API_KEY", "")
        )

    async def embed_texts(self, texts: list[str], batch_size: int = 32) -> list[list[float]]:
        if not texts:
            return []

        batches = [texts[i : i + batch_size] for i in range(0, len(texts), batch_size)]
        # Free tier rate limits are tight, so only 2 batches in flight at once.
        semaphore = asyncio.Semaphore(2)

        async def _limited(batch: list[str]) -> list[list[float]]:
            async with semaphore:
                return await self._embed_batch(batch, task_type="RETRIEVAL_DOCUMENT")

        results = await asyncio.gather(*(_limited(batch) for batch in batches))
        return [embedding for batch in results for embedding in batch]

    async def embed_query(self, text: str) -> list[float]:
        embeddings = await self._embed_batch([text], task_type="RETRIEVAL_QUERY")
        return embeddings[0]

    async def _embed_batch(self, texts: list[str], task_type: str) -> list[list[float]]:
        # Issue #10: total deadline for the whole retry loop, so a forced
        # 429 fails fast instead of hanging until the platform kills it.
        try:
            return await asyncio.wait_for(
                self._embed_batch_with_retries(texts, task_type),
                timeout=self._settings.embedding_batch_timeout_seconds,
            )
        except TimeoutError:
            raise ExternalServiceError(
                "Gemini",
                408,
                f"Gemini embedding timed out after {self._settings.embedding_batch_timeout_seconds}s (retry budget).",
            ) from None

    async def _embed_batch_with_retries(self, texts: list[str], task_type: str) -> list[list[float]]:
        failed_key_ids: set[str] = set()
        last_error: ExternalServiceError | None = None

        for _ in range(8):
            key_row = await self._db.choose_api_key("gemini", self._settings.key_rotation_cache_seconds, failed_key_ids) if self._db else None
            api_key = self._resolve_api_key(key_row)
            if not api_key:
                raise ExternalServiceError(
                    "Gemini",
                    None,
                    "No Gemini API key is configured. Set GEMINI_API_KEY on the backend host (free key from Google AI Studio, no card needed).",
                )
            # Retry rate limits / transient errors on the same key, rotate
            # only on auth / bad-request errors where the key itself is bad.
            # Issue #10: 3 attempts per key, backoff capped at 8s - the
            # total deadline above bounds the whole loop either way.
            for attempt in range(3):
                response = await self._client.post(
                    "/models/gemini-embedding-001:batchEmbedContents",
                    headers={"x-goog-api-key": api_key},
                    json={
                        "requests": [
                            {
                                "model": _GEMINI_MODEL,
                                "content": {"parts": [{"text": text}]},
                                "taskType": task_type,
                                "outputDimensionality": _EXPECTED_DIMENSION,
                            }
                            for text in texts
                        ]
                    },
                )
                if response.status_code == 200:
                    break
                if response.status_code in (429, 500, 502, 503):
                    last_error = ExternalServiceError("Gemini", response.status_code, response.text)
                    await asyncio.sleep(min(2 ** attempt, 8))
                    continue
                # 400 / 401 / 403: bad key or bad request, try the next key.
                if self._db and key_row:
                    failed_key_ids.add(key_row["id"])
                    await self._db.record_api_key_failure(key_row["id"], response.text)
                last_error = ExternalServiceError("Gemini", response.status_code, response.text)
                break
            else:
                # All 3 attempts were 429 / 5xx on this key, try the next key.
                continue
            if response.status_code == 200:
                if self._db and key_row:
                    await self._db.record_api_key_success(key_row["id"])
                break
            # Non-retryable error on this key, loop to the next key.
            continue
        else:
            if last_error:
                raise last_error
            raise ExternalServiceError("Gemini", None, "No enabled Gemini API key is available.")

        payload = response.json()
        # batchEmbedContents returns {"embeddings": [{"values": [...]}, ...]}
        # (single embedContent wraps it as {"embedding": {"values": [...]}}).
        embeddings = []
        for item in payload.get("embeddings", []):
            values = item["embedding"]["values"] if "embedding" in item else item["values"]
            embeddings.append(values)
        if len(embeddings) != len(texts):
            raise ExternalServiceError(
                "Gemini", None,
                f"Gemini returned {len(embeddings)} embeddings for {len(texts)} texts.",
            )
        for embedding in embeddings:
            if len(embedding) != _EXPECTED_DIMENSION:
                raise ExternalServiceError(
                    "Gemini", None,
                    f"Gemini returned {len(embedding)}-dim embeddings, expected {_EXPECTED_DIMENSION}.",
                )
        return embeddings
