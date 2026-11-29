"""Re-embed all backed-up Ragora chunks with Gemini (free tier).

Run AFTER supabase/gemini_embedding_migration.sql and AFTER deploying
the backend with GEMINI_API_KEY set. Run from the backend/ directory
on a Mac / laptop, with a real .env in backend/:

    cd backend
    python -m scripts.reembed_gemini

It reads chunk text from document_chunks_mistral_backup, embeds it
with gemini-embedding-001 (768-dim, RETRIEVAL_DOCUMENT), inserts the
new chunks, and marks each document ready again. Failed documents
are marked failed and skipped, not retried forever. The backup table
is NOT dropped by this script - drop it manually only after you have
checked chat answers work again.
"""

import asyncio
import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings
from app.services.db import DatabaseService
from app.services.embeddings import EmbeddingService


async def main() -> None:
    settings = get_settings()
    if not settings.gemini_api_key:
        print("Missing GEMINI_API_KEY. Set it in backend/.env first.")
        raise SystemExit(1)

    db = DatabaseService(settings)
    embeddings = EmbeddingService(settings, db)
    try:
        # Sanity check the key before touching any data.
        probe = await embeddings.embed_query("hello world")
        print(f"Gemini OK, query embedding dim = {len(probe)}")
        if len(probe) != settings.embedding_dimension:
            print(f"Expected {settings.embedding_dimension}-dim, got {len(probe)}-dim. Aborting.")
            raise SystemExit(1)

        offset = 0
        page_size = 200
        by_document: dict[str, list[dict]] = defaultdict(list)
        total = 0
        while True:
            rows = await db.list_backup_chunks(limit=page_size, offset=offset)
            if not rows:
                break
            for row in rows:
                by_document[row["document_id"]].append(row)
            total += len(rows)
            offset += len(rows)
            print(f"Loaded {total} backed-up chunks...")

        print(f"Re-embedding {total} chunks across {len(by_document)} documents...")
        done = 0
        failed_docs: list[str] = []
        for document_id, rows in by_document.items():
            rows.sort(key=lambda r: r["id"])
            user_id = rows[0]["user_id"]
            texts = [row["chunk_text"] for row in rows]
            try:
                vectors = await embeddings.embed_texts(texts)
                await db.insert_chunks(
                    user_id=user_id, document_id=document_id,
                    chunks=texts, embeddings=vectors,
                )
                await db.update_document_chunk_count(
                    document_id=document_id, chunk_count=len(texts), status="ready",
                )
                done += 1
                print(f"[{done}/{len(by_document)}] {document_id}: {len(texts)} chunks ready")
            except Exception as exc:  # noqa: BLE001 - one bad document must not stop the rest
                failed_docs.append(document_id)
                print(f"[{done + 1}/{len(by_document)}] {document_id}: FAILED: {exc}")
                try:
                    await db.update_document_status(document_id=document_id, status="failed")
                except Exception:
                    pass

        print(f"Done. {done} documents ready, {len(failed_docs)} failed.")
        if failed_docs:
            print("Failed documents (re-upload them):")
            for document_id in failed_docs:
                print(f"  - {document_id}")
        print("Backup table left in place. Drop it only after chat works:")
        print("  drop table public.document_chunks_mistral_backup;")
    finally:
        await embeddings.close()
        await db.close()


if __name__ == "__main__":
    asyncio.run(main())
