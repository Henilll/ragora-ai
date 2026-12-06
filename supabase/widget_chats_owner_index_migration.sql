-- Issue #24: index for the owner filter used by get_widget_chats and
-- the analytics route. Run in the Supabase SQL editor.
create index if not exists widget_chats_owner_idx
  on public.widget_chats (owner_user_id, timestamp desc);
