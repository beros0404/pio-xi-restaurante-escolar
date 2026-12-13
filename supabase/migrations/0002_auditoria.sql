create function public.audit_row() returns trigger
language plpgsql security definer set search_path = '' as
$$ begin
  insert into public.audit_logs(user_id, action, entity, entity_id)
  values (auth.uid(), lower(tg_op), tg_table_name, to_jsonb(new)->>'id');
  return new;
end $$;
create trigger audit after insert or update on public.students for each row execute function public.audit_row();
create trigger audit after insert or update on public.grades for each row execute function public.audit_row();
create trigger audit after insert or update on public.profiles for each row execute function public.audit_row();
