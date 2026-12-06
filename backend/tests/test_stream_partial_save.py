"""Issue #22 tests: a mid-stream LLM failure saves the partial answer
marked incomplete, and a stalled stream sends heartbeats.

Run from backend/: python -m unittest tests.test_stream_partial_save -v
No Supabase, no network - the LLM service and the database are stubbed.
"""
import asyncio
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.routes import _aiter_with_heartbeat, _stream_and_save_answer, _stream_widget_answer
from app.services.errors import ExternalServiceError
from app.services.llm import RagAnswerInput


async def _collect(gen):
    return [chunk async for chunk in gen]


class _FailingLlm:
    def __init__(self, tokens):
        self._tokens = tokens

    async def stream_widget_answer(self, **kwargs):
        for token in self._tokens:
            yield token
        raise ExternalServiceError("Groq", 500, "boom")

    async def stream_rag_answer(self, payload):
        for token in self._tokens:
            yield token
        raise ExternalServiceError("Groq", 500, "boom")


class _HappyLlm:
    def __init__(self, tokens):
        self._tokens = tokens

    async def stream_widget_answer(self, **kwargs):
        for token in self._tokens:
            yield token

    async def stream_rag_answer(self, payload):
        for token in self._tokens:
            yield token


class _StubDb:
    def __init__(self):
        self.widget_chats = []
        self.chats = []

    async def insert_widget_chat(self, widget_id, owner_user_id, visitor_id, message, role, **kwargs):
        self.widget_chats.append({"message": message, "role": role, **kwargs})

    async def insert_chat(self, user_id, message, role):
        self.chats.append({"message": message, "role": role})


class TestWidgetStreamError(unittest.TestCase):
    def test_partial_answer_saved_with_marker_before_error_event(self):
        db = _StubDb()
        widget = {"widget_id": "w1", "fallback_message": "I don't know."}
        chunks = asyncio.run(
            _collect(
                _stream_widget_answer(
                    _FailingLlm(["Hello ", "world"]),
                    db,
                    widget,
                    "owner1",
                    "visitor1",
                    "ctx",
                    "What?",
                    ["[S1] f.pdf"],
                    started_at=0.0,
                )
            )
        )
        self.assertEqual(len(db.widget_chats), 1)
        saved = db.widget_chats[0]
        self.assertEqual(saved["role"], "bot")
        self.assertIn("Hello world", saved["message"])
        self.assertIn("[incomplete - error ref", saved["message"])
        self.assertFalse(saved["had_answer"])
        self.assertTrue(any("event: error" in chunk for chunk in chunks))
        self.assertTrue(any('"Hello "' in chunk for chunk in chunks))
        self.assertTrue(any('"world"' in chunk for chunk in chunks))

    def test_empty_partial_still_saves_a_bot_row(self):
        db = _StubDb()
        widget = {"widget_id": "w1", "fallback_message": "I don't know."}
        asyncio.run(
            _collect(
                _stream_widget_answer(
                    _FailingLlm([]),
                    db,
                    widget,
                    "owner1",
                    "visitor1",
                    "ctx",
                    "What?",
                    [],
                    started_at=0.0,
                )
            )
        )
        self.assertEqual(len(db.widget_chats), 1)
        self.assertIn("[incomplete - error ref", db.widget_chats[0]["message"])

    def test_happy_path_unchanged(self):
        db = _StubDb()
        widget = {"widget_id": "w1", "fallback_message": "I don't know."}
        chunks = asyncio.run(
            _collect(
                _stream_widget_answer(
                    _HappyLlm(["Hello ", "world"]),
                    db,
                    widget,
                    "owner1",
                    "visitor1",
                    "ctx",
                    "What?",
                    ["[S1] f.pdf"],
                    started_at=0.0,
                )
            )
        )
        self.assertEqual(len(db.widget_chats), 1)
        self.assertEqual(db.widget_chats[0]["message"], "Hello world")
        self.assertNotIn("[incomplete", db.widget_chats[0]["message"])
        self.assertTrue(any("event: done" in chunk for chunk in chunks))


class TestPlaygroundStreamError(unittest.TestCase):
    def _payload(self):
        return RagAnswerInput(
            workspace="ws",
            question="What?",
            context="ctx",
            documents_summary="docs",
            memory="mem",
            sources=[],
        )

    def test_partial_answer_saved_with_marker(self):
        db = _StubDb()
        chunks = asyncio.run(_collect(_stream_and_save_answer(_FailingLlm(["Part", "ial"]), db, "ws", self._payload(), [])))
        self.assertEqual(len(db.chats), 1)
        self.assertEqual(db.chats[0]["role"], "bot")
        self.assertIn("Partial", db.chats[0]["message"])
        self.assertIn("[incomplete - error ref", db.chats[0]["message"])
        self.assertTrue(any("event: error" in chunk for chunk in chunks))


class TestHeartbeat(unittest.TestCase):
    def test_slow_stream_sends_heartbeat_before_token(self):
        async def _slow():
            await asyncio.sleep(0.2)
            yield "token1"

        chunks = asyncio.run(_collect(_aiter_with_heartbeat(_slow(), heartbeat_seconds=0.05)))
        self.assertIn(": heartbeat\n\n", chunks)
        self.assertIn("token1", chunks)

    def test_fast_stream_sends_no_heartbeat(self):
        async def _fast():
            yield "a"
            yield "b"

        chunks = asyncio.run(_collect(_aiter_with_heartbeat(_fast(), heartbeat_seconds=15.0)))
        self.assertEqual(chunks, ["a", "b"])


if __name__ == "__main__":
    unittest.main()
