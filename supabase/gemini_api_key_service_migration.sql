-- Issue #8: allow storing Gemini API keys in the admin key pool.
-- The backend already accepts service='gemini' (routes + schemas), but the
-- live api_keys CHECK constraint only allowed groq/mistral, so saving a
-- Gemini key from Admin failed with a constraint violation. Run this once
-- in the Supabase SQL editor (it is also fixed in schema.sql and
-- admin_upgrade.sql for fresh installs).
alter table public.api_keys drop constraint if exists api_keys_service_check;
alter table public.api_keys
  add constraint api_keys_service_check check (service in ('groq', 'mistral', 'gemini'));
