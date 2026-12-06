-- Issue #21: store extraction coverage on documents so scanned PDFs are
-- flagged instead of silently becoming ready-but-empty documents.
-- Run in the Supabase SQL editor.
alter table public.documents add column if not exists extracted_pages integer not null default 0;
alter table public.documents add column if not exists total_pages integer not null default 0;
