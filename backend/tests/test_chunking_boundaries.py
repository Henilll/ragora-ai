"""Issue #20 tests: oversized units are cut at sentence ends, newlines
or word boundaries - never mid-sentence, mid-row or mid-word.

Run from backend/: python -m unittest tests.test_chunking_boundaries -v
No Supabase, no network - pure chunking functions.
"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.chunking import chunk_text

CHUNK_SIZE = 1100


def _long_paragraph(sentences=40):
    topics = [
        "The refund policy covers all purchases made in store",
        "Exchanges are accepted within thirty days of purchase",
        "Customers must keep the original receipt for any return",
        "The warranty period starts on the date of delivery",
        "Delivery is free for orders above fifty dollars",
        "Support answers within one business day on weekdays",
        "The store opens at nine in the morning every day",
        "Members earn points on every purchase they make",
    ]
    parts = []
    for index in range(sentences):
        parts.append(topics[index % len(topics)] + f" for order {index + 1}.")
    return " ".join(parts)


def _table_text(rows=40):
    lines = ["Product | Price | Stock"]
    for index in range(1, rows + 1):
        lines.append(f"Widget {index:02d} | ${index * 10}.00 | {index * 3} units in stock")
    return "\n".join(lines)


class TestOversizedParagraph(unittest.TestCase):
    def test_chunks_end_at_sentence_boundaries(self):
        text = _long_paragraph()
        self.assertGreater(len(text), CHUNK_SIZE)
        chunks = chunk_text(text, chunk_size=CHUNK_SIZE, overlap=160)
        self.assertGreater(len(chunks), 1)
        for chunk in chunks[:-1]:
            self.assertIn(chunk[-1], ".!?", f"chunk ends mid-sentence: ...{chunk[-40:]}")

    def test_chunks_start_at_word_boundaries(self):
        text = _long_paragraph()
        chunks = chunk_text(text, chunk_size=CHUNK_SIZE, overlap=160)
        for chunk in chunks:
            probe = chunk[:20]
            index = text.find(probe)
            self.assertGreaterEqual(index, 0, f"chunk start not found in text: {probe!r}")
            self.assertTrue(index == 0 or text[index - 1].isspace(), f"chunk starts mid-word: {probe!r}")

    def test_no_chunk_is_a_sliver(self):
        chunks = chunk_text(_long_paragraph(), chunk_size=CHUNK_SIZE, overlap=160)
        for chunk in chunks[:-1]:
            self.assertGreaterEqual(len(chunk), CHUNK_SIZE // 2, f"sliver chunk: {chunk!r}")


class TestTableRows(unittest.TestCase):
    def test_chunks_split_at_row_boundaries(self):
        text = _table_text()
        self.assertGreater(len(text), CHUNK_SIZE)
        rows = set(text.split("\n"))
        chunks = chunk_text(text, chunk_size=CHUNK_SIZE, overlap=160)
        self.assertGreater(len(chunks), 1)
        for chunk in chunks:
            for line in chunk.split("\n"):
                self.assertIn(line.strip(), rows, f"partial row in chunk: {line!r}")


class TestSingleLongSentence(unittest.TestCase):
    def test_hard_cut_only_when_unavoidable(self):
        sentence = " ".join(["word"] * 300) + "."
        self.assertGreater(len(sentence), CHUNK_SIZE)
        chunks = chunk_text(sentence, chunk_size=CHUNK_SIZE, overlap=160)
        self.assertGreater(len(chunks), 1)
        self.assertTrue(all(chunk.strip() for chunk in chunks))
        self.assertTrue(all(len(chunk) <= CHUNK_SIZE for chunk in chunks))
        # Nothing is lost: the first chunk starts the sentence and the
        # last chunk carries its end.
        self.assertTrue(chunks[0].startswith("word"))
        self.assertTrue(chunks[-1].rstrip().endswith("."))


class TestOverlapCarry(unittest.TestCase):
    def test_overlap_starts_at_a_whole_word(self):
        paragraphs = []
        for index in range(12):
            paragraphs.append(_long_paragraph(sentences=6).replace("order", f"batch {index} order"))
        text = "\n\n".join(paragraphs)
        words = set(text.split())
        chunks = chunk_text(text, chunk_size=CHUNK_SIZE, overlap=160)
        self.assertGreater(len(chunks), 1)
        for chunk in chunks:
            first_word = chunk.split()[0].strip(".,!?")
            self.assertIn(first_word, words, f"chunk starts mid-word: {first_word!r}")


class TestBasicBehaviourPreserved(unittest.TestCase):
    def test_short_text_is_one_chunk(self):
        # Sentences are joined with a blank line; the text stays whole.
        self.assertEqual(chunk_text("Hello world. This is a test."), ["Hello world.\n\nThis is a test."])

    def test_empty_text_is_no_chunks(self):
        self.assertEqual(chunk_text("   \n\n  "), [])


if __name__ == "__main__":
    unittest.main()
