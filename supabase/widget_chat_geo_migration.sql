-- Visitor location on widget chats (admin Visitors section).
-- Run once in the Supabase SQL editor. country_code is the 2-letter code
-- from Vercel's x-vercel-ip-country header, city from x-vercel-ip-city.
-- Both are nullable: chats recorded before this migration, or from
-- non-Vercel traffic, stay NULL and show as "Unknown" in the admin panel.
alter table public.widget_chats add column if not exists country_code text;
alter table public.widget_chats add column if not exists city text;

create index if not exists widget_chats_timestamp_idx
  on public.widget_chats (timestamp desc);
