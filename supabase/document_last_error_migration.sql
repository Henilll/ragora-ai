-- Issue #18: store the failure reason on documents so the dashboard can
-- show it instead of only "Failed". Run in the Supabase SQL editor.
alter table public.documents add column if not exists last_error text not null default '';
