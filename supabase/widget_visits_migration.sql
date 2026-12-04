-- Site visits (admin Site visitors page): one row per visitor per day
-- per widget. The widget sends a visit beacon on every page load and the
-- unique key dedupes it to a single row. Run once in the Supabase SQL
-- editor. country_code is the 2-letter code from Vercel's
-- x-vercel-ip-country header, city from x-vercel-ip-city. Both are
-- nullable: visits recorded off Vercel stay NULL and show as "Unknown".
create table if not exists public.widget_visits (
  id bigserial primary key,
  widget_id text not null,
  owner_user_id text not null,
  visitor_id text not null,
  visit_date date not null default CURRENT_DATE,
  country_code text,
  city text,
  created_at timestamptz not null default now(),
  unique(widget_id, visitor_id, visit_date)
);

create index if not exists widget_visits_owner_date_idx
  on public.widget_visits (owner_user_id, visit_date desc);
create index if not exists widget_visits_widget_date_idx
  on public.widget_visits (widget_id, visit_date desc);

alter table public.widget_visits enable row level security;
