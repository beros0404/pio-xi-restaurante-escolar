-- Código automático de 6 dígitos
create sequence public.student_code_seq start 100001 maxvalue 999999;
alter table public.students alter column student_code set default nextval('public.student_code_seq')::text;
grant usage on sequence public.student_code_seq to authenticated, service_role;

alter table public.grades add column sort_order int not null default 999;
update public.grades set active = false;
insert into public.grades (name, academic_year, sort_order)
select case n when 0 then 'Preescolar ' || g else n || g end, 2027, n * 10 + i
from generate_series(0, 11) n, unnest(array['A','B','C','D']) with ordinality as t(g, i)
on conflict (name, academic_year) do update set active = true, sort_order = excluded.sort_order;

create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = '' as
$$ begin
  insert into public.audit_logs(user_id, action, entity, entity_id)
  values (auth.uid(), lower(tg_op), tg_table_name, coalesce(to_jsonb(new)->>'id', to_jsonb(new)->>'student_id'));
  return new;
end $$;
create trigger audit after insert or update on public.student_photos for each row execute function public.audit_row();
