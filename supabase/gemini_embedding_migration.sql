-- Ragora: switch embeddings from Mistral (1024-dim, paid) to Gemini
-- gemini-embedding-001 (768-dim, free tier, no card).
--
-- RUN THIS ONCE, in Supabase SQL Editor, in this exact order:
--   1. Run this file. It backs up chunk text, deletes the old 1024-dim
--      chunks, and changes the column + match function to vector(768).
--      Chat will return no document results until step 3 is done.
--   2. Deploy the backend from main (new EmbeddingService uses Gemini).
--      Set GEMINI_API_KEY on the backend host first.
--   3. Run backend/scripts/reembed_gemini.py from your Mac with the same
--      .env. It re-embeds every backed-up chunk with Gemini and marks
--      each document ready again.
--   4. Only after step 3 succeeds, drop the backup table:
--        drop table public.document_chunks_mistral_backup;
--   Documents that were already 'failed' (e.g. Mistral billing failures)
--   have no chunks to back up, so they stay failed - re-upload them.
--
-- Why the backup + delete: pgvector cannot cast a 1024-dim vector to
-- vector(768), so the column cannot be altered while old rows exist.

-- 1. Back up chunk text (only the first run populates it).
create table if not exists public.document_chunks_mistral_backup (
  id bigint primary key,
  document_id uuid not null,
  user_id text not null,
  chunk_text text not null
);

insert into public.document_chunks_mistral_backup (id, document_id, user_id, chunk_text)
select id, document_id, user_id, chunk_text
from public.document_chunks
on conflict (id) do nothing;

-- 2. Mark affected documents as processing while their chunks are gone.
update public.documents d
set status = 'processing'
where d.id in (select distinct document_id from public.document_chunks_mistral_backup)
  and d.status = 'ready';

-- 3. Delete old chunks, then shrink the column to 768-dim.
delete from public.document_chunks;

drop index if exists public.document_chunks_embedding_hnsw_idx;

alter table public.document_chunks
  alter column embedding type vector(768);

create index if not exists document_chunks_embedding_hnsw_idx
  on public.document_chunks
  using hnsw (embedding vector_cosine_ops);

-- 4. Match function must take the same 768-dim query vector.
create or replace function public.match_document_chunks(
  query_embedding vector(768),
  match_user_id text,
  match_count integer default 12
)
returns table (
  id bigint,
  document_id uuid,
  chunk_text text,
  similarity double precision
)
language sql
stable
as $$
  select
    dc.id,
    dc.document_id,
    dc.chunk_text,
    1 - (dc.embedding <=> query_embedding) as similarity
  from public.document_chunks dc
  join public.documents d on d.id = dc.document_id
  where dc.user_id = match_user_id
    and d.status = 'ready'
  order by dc.embedding <=> query_embedding
  limit least(match_count, 20);
$$;
