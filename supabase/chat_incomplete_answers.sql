alter table public.chats
  add column if not exists had_answer boolean;
