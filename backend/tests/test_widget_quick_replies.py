"""Quick reply tests: the tappable buttons under a bot answer.

The backend picks them deterministically from the question and the
answer (no extra LLM call), and the widget stream carries them as a
`quick_replies` SSE event after the answer text, so they can never leak
into the visible answer. Calls the real helpers with stubbed LLM/db.
No Supabase, no network.
"""
import asyncio
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.routes import _quick_replies, _quick_replies_event, _stream_and_save_answer, _stream_widget_answer
from app.services.llm import RagAnswerInput


async def _collect(gen):
    return [chunk async for chunk in gen]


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


def _quick_replies_payload(chunks):
    """Parse the quick_replies event out of collected SSE chunks."""
    for chunk in chunks:
        if chunk.startswith("event: quick_replies"):
            data = chunk.split("data: ", 1)[1].strip()
            return json.loads(data)
    return None


class TestQuickReplies(unittest.TestCase):
    def test_no_answer_hands_off_to_a_person(self):
        replies = _quick_replies("Do you support refunds?", "I don't know.")
        self.assertEqual([r.label for r in replies], ["Talk to a person", "What can you help with?"])
        self.assertEqual(replies[0].action, "lead")
        self.assertEqual(replies[1].action, "send")

    def test_no_answer_with_custom_fallback(self):
        replies = _quick_replies(
            "Do you support refunds?",
            "I do not know based on the provided documents.",
            "I do not know based on the provided documents.",
        )
        self.assertEqual(replies[0].label, "Talk to a person")
        self.assertEqual(replies[0].action, "lead")

    def test_pricing_question_offers_demo_and_person(self):
        replies = _quick_replies("What is your pricing?", "Our pricing starts with a free plan.")
        self.assertEqual([r.label for r in replies], ["Book a demo", "Talk to a person"])
        self.assertTrue(all(r.action == "lead" for r in replies))

    def test_answered_question_offers_followups(self):
        replies = _quick_replies("What is the refund policy?", "Refunds are available within 30 days of purchase.")
        self.assertEqual(
            [r.label for r in replies],
            ["Explain this in simpler terms", "What are the next steps?"],
        )
        self.assertTrue(all(r.action == "send" for r in replies))

    def test_replies_are_capped_and_labelled(self):
        replies = _quick_replies("What is the refund policy?", "Refunds are available within 30 days.")
        self.assertLessEqual(len(replies), 3)
        self.assertTrue(all(r.label and r.message for r in replies))

    def test_event_shape(self):
        replies = _quick_replies("What is your pricing?", "Our pricing starts with a free plan.")
        event = _quick_replies_event(replies)
        self.assertTrue(event.startswith("event: quick_replies\ndata: "))
        payload = json.loads(event.split("data: ", 1)[1].strip())
        self.assertEqual(payload[0]["label"], "Book a demo")
        self.assertEqual(payload[0]["action"], "lead")


class TestQuickRepliesStream(unittest.TestCase):
    def test_widget_stream_carries_replies_before_done(self):
        db = _StubDb()
        widget = {"widget_id": "w1", "fallback_message": "I don't know."}
        chunks = asyncio.run(
            _collect(
                _stream_widget_answer(
                    _HappyLlm(["Our pricing ", "starts with a free plan."]),
                    db,
                    widget,
                    "owner1",
                    "visitor1",
                    "ctx",
                    "What is your pricing?",
                    ["[S1] pricing.pdf"],
                    started_at=0.0,
                )
            )
        )
        payload = _quick_replies_payload(chunks)
        self.assertIsNotNone(payload)
        self.assertEqual([r["label"] for r in payload], ["Book a demo", "Talk to a person"])
        # The replies event comes before done, and the reply text never
        # appears as an answer token.
        event_names = [c.split("\n")[0] for c in chunks]
        self.assertLess(event_names.index("event: quick_replies"), event_names.index("event: done"))
        token_chunks = [c for c in chunks if c.startswith("data: ")]
        self.assertFalse(any("Book a demo" in c for c in token_chunks))

    def test_widget_stream_no_answer_case(self):
        db = _StubDb()
        widget = {"widget_id": "w1", "fallback_message": "I don't know."}
        chunks = asyncio.run(
            _collect(
                _stream_widget_answer(
                    _HappyLlm(["I don't know."]),
                    db,
                    widget,
                    "owner1",
                    "visitor1",
                    "ctx",
                    "Do you support refunds?",
                    [],
                    started_at=0.0,
                )
            )
        )
        payload = _quick_replies_payload(chunks)
        self.assertIsNotNone(payload)
        self.assertEqual(payload[0]["label"], "Talk to a person")
        self.assertEqual(payload[0]["action"], "lead")

    def test_playground_stream_carries_replies(self):
        db = _StubDb()
        payload = RagAnswerInput(
            workspace="ws1",
            question="What is the refund policy?",
            context="ctx",
            documents_summary="",
            memory="",
            sources=[],
        )
        chunks = asyncio.run(
            _collect(
                _stream_and_save_answer(
                    _HappyLlm(["Refunds ", "within 30 days."]),
                    db,
                    "ws1",
                    payload,
                    ["[S1] policy.pdf"],
                )
            )
        )
        parsed = _quick_replies_payload(chunks)
        self.assertIsNotNone(parsed)
        self.assertEqual(parsed[0]["label"], "Explain this in simpler terms")


if __name__ == "__main__":
    unittest.main()
