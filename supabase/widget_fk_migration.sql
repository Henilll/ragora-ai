-- Issue #25: deleting a widget cascades to its chats, feedback and
-- visits. Run in the Supabase SQL editor.
-- Orphan rows (their widget was deleted before this FK existed) are
-- removed first, otherwise the constraint cannot be created.
delete from public.widget_chats where widget_id not in (select widget_id from public.chat_widgets);
delete from public.widget_feedback where widget_id not in (select widget_id from public.chat_widgets);
delete from public.widget_visits where widget_id not in (select widget_id from public.chat_widgets);
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'widget_chats_widget_id_fkey') then
    alter table public.widget_chats add constraint widget_chats_widget_id_fkey foreign key (widget_id) references public.chat_widgets (widget_id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'widget_feedback_widget_id_fkey') then
    alter table public.widget_feedback add constraint widget_feedback_widget_id_fkey foreign key (widget_id) references public.chat_widgets (widget_id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'widget_visits_widget_id_fkey') then
    alter table public.widget_visits add constraint widget_visits_widget_id_fkey foreign key (widget_id) references public.chat_widgets (widget_id) on delete cascade;
  end if;
end $$;
