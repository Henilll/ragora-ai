-- Issue #9: keep extracted document text so a document stuck in processing
-- (its background embedding task was killed after the upload response) can
-- be re-embedded without the original file. Run once in the Supabase SQL
-- editor. Documents uploaded before this column exists have NULL text and
-- must be re-uploaded to retry; the retry endpoint reports that.
alter table public.documents add column if not exists extracted_text text;
