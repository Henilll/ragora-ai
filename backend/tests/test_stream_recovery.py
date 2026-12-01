"""Regression tests for partial chat responses and SSE stream recovery."""
import asyncio
import sys
import unittest
from pathlib import Path
from typing import AsyncIterator
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.routes import (
    _format_recent_memory,
    _format_widget_memory,
    _stream_and_save_answer,
    _stream_widget_answer,
    _stream_with_heartbeats,
)
from app.api import routes as routes_module
from app.services.errors import ExternalServiceError


class _ChatDB:
    def __init__(self) -> None:
        self.rows: list[dict[str, object]] = []

    async def insert_chat(self, **row: object) -> None:
        self.rows.append(row)

    async def insert_widget_chat(self, *args: object, **kwargs: object) -> None:
        self.rows.append({"args": args, **kwargs})


class _FailingLLM:
    async def stream_rag_answer(self, payload: object) -> AsyncIterator[str]:
        yield "A partial answer"
        raise ExternalServiceError("Groq", 503, "unavailable")

    async def stream_widget_answer(self, **kwargs: object) -> AsyncIterator[str]:
        yield "A partial widget answer"
        raise ExternalServiceError("Groq", 503, "unavailable")


class _SuccessfulLLM:
    async def stream_rag_answer(self, payload: object) -> AsyncIterator[str]:
        yield "A complete answer"


class _FailingBeforeFirstTokenLLM:
    async def stream_rag_answer(self, payload: object) -> AsyncIterator[str]:
        if False:
            yield "unreachable"
        raise ExternalServiceError("Groq", 503, "unavailable")


class _StalledLLM:
    async def stream_rag_answer(self, payload: object) -> AsyncIterator[str]:
        yield "Before disconnect"
        await asyncio.Event().wait()


class _SlowLLM:
    async def stream_rag_answer(self, payload: object) -> AsyncIterator[str]:
        await asyncio.sleep(0.03)
        yield "After heartbeat"


class TestStreamRecovery(unittest.TestCase):
    def test_playground_error_saves_partial_answer_before_error_event(self) -> None:
        async def run():
            db = _ChatDB()
            events = []
            async for event in _stream_and_save_answer(_FailingLLM(), db, "user-1", object(), []):
                events.append(event)
                if "event: error" in event:
                    self.assertIs(db.rows[0]["had_answer"], False)
            return db, events

        db, events = asyncio.run(run())
        self.assertEqual(db.rows, [{
            "user_id": "user-1",
            "message": "A partial answer",
            "role": "bot",
            "had_answer": False,
        }])
        self.assertTrue(any('data: "A partial answer"' in event for event in events))
        self.assertTrue(any("event: error" in event for event in events))
        self.assertFalse(any("event: done" in event for event in events))

    def test_widget_error_saves_partial_answer_as_unanswered(self) -> None:
        async def run():
            db = _ChatDB()
            events = []
            async for event in _stream_widget_answer(
                _FailingLLM(),
                db,
                {"widget_id": "widget-1", "fallback_message": "I do not know."},
                "owner-1",
                "visitor-1",
                "context",
                "question",
                [],
                1.0,
            ):
                events.append(event)
                if "event: error" in event:
                    self.assertEqual(len(db.rows), 1)
            return db, events

        db, events = asyncio.run(run())
        saved = db.rows[0]
        self.assertEqual(saved["args"][3], "A partial widget answer")
        self.assertEqual(saved["args"][4], "bot")
        self.assertIs(saved["had_answer"], False)
        self.assertTrue(any("event: error" in event for event in events))

    def test_failure_before_first_token_still_saves_bot_row(self) -> None:
        async def run():
            db = _ChatDB()
            events = [event async for event in _stream_and_save_answer(
                _FailingBeforeFirstTokenLLM(), db, "user-1", object(), []
            )]
            return db, events

        db, events = asyncio.run(run())
        self.assertEqual(db.rows[0]["message"], "")
        self.assertIs(db.rows[0]["had_answer"], False)
        self.assertTrue(any("event: error" in event for event in events))

    def test_success_still_saves_complete_answer_and_done_event(self) -> None:
        async def run():
            db = _ChatDB()
            events = [event async for event in _stream_and_save_answer(
                _SuccessfulLLM(), db, "user-1", object(), []
            )]
            return db, events

        db, events = asyncio.run(run())
        self.assertEqual(db.rows[0]["message"], "A complete answer")
        self.assertIs(db.rows[0]["had_answer"], True)
        self.assertTrue(any("event: done" in event for event in events))

    def test_client_disconnect_saves_partial_answer(self) -> None:
        async def run():
            db = _ChatDB()
            stream = _stream_and_save_answer(_StalledLLM(), db, "user-1", object(), [])
            await stream.__anext__()
            await stream.__anext__()
            next_event = asyncio.create_task(stream.__anext__())
            await asyncio.sleep(0)
            next_event.cancel()
            with self.assertRaises(asyncio.CancelledError):
                await next_event
            return db

        db = asyncio.run(run())
        self.assertEqual(db.rows[0]["message"], "Before disconnect")
        self.assertIs(db.rows[0]["had_answer"], False)

    def test_slow_stream_emits_heartbeat(self) -> None:
        async def delayed_tokens() -> AsyncIterator[str]:
            await asyncio.sleep(0.03)
            yield "token"

        async def run():
            return [item async for item in _stream_with_heartbeats(delayed_tokens(), 0.005)]

        items = asyncio.run(run())
        self.assertIsNone(items[0])
        self.assertIn("token", items)

    def test_chat_sse_emits_comment_heartbeat(self) -> None:
        async def run():
            db = _ChatDB()
            with patch.object(routes_module, "SSE_HEARTBEAT_INTERVAL_SECONDS", 0.005):
                return [event async for event in _stream_and_save_answer(
                    _SlowLLM(), db, "user-1", object(), []
                )]

        events = asyncio.run(run())
        self.assertIn(": heartbeat\n\n", events)
        self.assertTrue(any("After heartbeat" in event for event in events))

    def test_incomplete_answers_are_labeled_in_followup_memory(self) -> None:
        chat_memory = _format_recent_memory(
            [
                {"role": "bot", "message": "partial chat", "had_answer": False},
                {"role": "user", "message": "continue"},
            ],
            "continue",
        )
        widget_memory = _format_widget_memory(
            [
                {"role": "user", "message": "continue"},
                {"role": "bot", "message": "partial widget", "had_answer": False},
            ],
            "continue",
        )
        self.assertIn("Assistant (incomplete response): partial chat", chat_memory)
        self.assertIn("Assistant (incomplete response): partial widget", widget_memory)


if __name__ == "__main__":
    unittest.main()
