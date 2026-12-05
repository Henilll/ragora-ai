"""Issue #19 tests: a follow-up question retrieves on a standalone
rewritten query built from the previous user question.

Run from backend/: python -m unittest tests.test_followup_rewrite -v
No Supabase, no network - the embedding service and the database are
stubbed; only the rewrite helpers and _retrieve_context are exercised.
"""
import asyncio
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.routes import _is_follow_up, _prior_user_messages, _retrieve_context, _standalone_query
from app.core.config import Settings


def _settings():
    return Settings(
        supabase_url="https://x.supabase.co",
        supabase_service_role_key="k",
        groq_api_key="g",
        jwt_secret="s",
    )


class _StubEmbeddings:
    def __init__(self):
        self.queries = []

    async def embed_query(self, question):
        self.queries.append(question)
        return [0.1] * 8


class _StubDb:
    def __init__(self, matches):
        self._matches = matches

    async def match_chunks(self, user_id, embedding, top_k):
        return list(self._matches)

    async def get_document_map(self, user_id):
        return {
            "doc-refund": {"file_name": "refund-policy.pdf"},
            "doc-hours": {"file_name": "office-hours.pdf"},
        }


class TestIsFollowUp(unittest.TestCase):
    def test_cue_phrases_are_follow_ups(self):
        for question in [
            "What about exchanges?",
            "How about that?",
            "And the price?",
            "Tell me more",
            "Why?",
            "What else?",
            "Also, is there a discount?",
        ]:
            self.assertTrue(_is_follow_up(question), question)

    def test_pronoun_fragments_are_follow_ups(self):
        for question in [
            "What about the second one?",
            "And that one?",
            "Is it free?",
        ]:
            self.assertTrue(_is_follow_up(question), question)

    def test_standalone_questions_are_not_follow_ups(self):
        for question in [
            "What is the refund policy?",
            "What is the price?",
            "How do I reset my password?",
            "",
            "   ",
        ]:
            self.assertFalse(_is_follow_up(question), repr(question))


class TestStandaloneQuery(unittest.TestCase):
    def test_acceptance_pair_expands(self):
        prior = ["What is the refund policy?"]
        query = _standalone_query("What about exchanges?", prior)
        self.assertEqual(query, "What is the refund policy? What about exchanges?")

    def test_standalone_question_unchanged(self):
        self.assertEqual(_standalone_query("What is the price?", ["What is the refund policy?"]), "What is the price?")

    def test_no_history_means_raw_question(self):
        self.assertEqual(_standalone_query("Tell me more", []), "Tell me more")

    def test_uses_most_recent_prior_question(self):
        prior = ["What are the office hours?", "What is the refund policy?"]
        self.assertEqual(
            _standalone_query("Tell me more", prior),
            "What is the refund policy? Tell me more",
        )


class TestPriorUserMessages(unittest.TestCase):
    def _rows(self):
        return [
            {"role": "user", "message": "What is the refund policy?", "timestamp": "2026-12-05T09:00:00"},
            {"role": "bot", "message": "Refunds within 30 days.", "timestamp": "2026-12-05T09:00:01"},
            {"role": "user", "message": "What about exchanges?", "timestamp": "2026-12-05T09:00:02"},
        ]

    def test_chronological_rows_drop_current_and_keep_prior(self):
        self.assertEqual(
            _prior_user_messages(self._rows(), "What about exchanges?"),
            ["What is the refund policy?"],
        )

    def test_most_recent_first_rows_give_same_result(self):
        rows = list(reversed(self._rows()))
        self.assertEqual(
            _prior_user_messages(rows, "What about exchanges?"),
            ["What is the refund policy?"],
        )

    def test_keeps_only_last_two_prior_questions(self):
        rows = [
            {"role": "user", "message": "First?", "timestamp": "2026-12-05T09:00:00"},
            {"role": "user", "message": "Second?", "timestamp": "2026-12-05T09:01:00"},
            {"role": "user", "message": "Third?", "timestamp": "2026-12-05T09:02:00"},
            {"role": "user", "message": "Tell me more", "timestamp": "2026-12-05T09:03:00"},
        ]
        self.assertEqual(_prior_user_messages(rows, "Tell me more"), ["Second?", "Third?"])


class TestRetrieveContextUsesStandaloneQuery(unittest.TestCase):
    def test_retrieval_embeds_the_standalone_query(self):
        matches = [
            {"document_id": "doc-refund", "chunk_text": "Our refund policy allows returns within 30 days.", "similarity": 0.9},
            {"document_id": "doc-hours", "chunk_text": "The office is open 9 to 5.", "similarity": 0.9},
        ]
        embeddings = _StubEmbeddings()
        db = _StubDb(matches)
        standalone = _standalone_query("What about exchanges?", ["What is the refund policy?"])
        context, sources = asyncio.run(_retrieve_context("ws", standalone, db, embeddings, _settings()))
        self.assertEqual(embeddings.queries, ["What is the refund policy? What about exchanges?"])
        self.assertIn("[S1] refund-policy.pdf", sources)
        self.assertIn("refund policy", context.lower())

    def test_tell_me_more_falls_back_to_previous_topic(self):
        matches = [
            {"document_id": "doc-hours", "chunk_text": "The office is open 9 to 5.", "similarity": 0.9},
            {"document_id": "doc-refund", "chunk_text": "Our refund policy allows returns within 30 days.", "similarity": 0.9},
        ]
        embeddings = _StubEmbeddings()
        db = _StubDb(matches)
        standalone = _standalone_query("Tell me more", ["What is the refund policy?"])
        context, sources = asyncio.run(_retrieve_context("ws", standalone, db, embeddings, _settings()))
        # The expanded query carries the previous topic, so the refund
        # chunk outranks the unrelated one even though it was listed second.
        self.assertEqual(sources[0], "[S1] refund-policy.pdf")
        self.assertIn("refund policy", context.lower())


if __name__ == "__main__":
    unittest.main()
