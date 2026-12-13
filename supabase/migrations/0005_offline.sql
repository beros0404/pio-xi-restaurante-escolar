drop function if exists public.register_attendance(uuid, text, uuid);
create or replace function public.register_attendance(p_event_id uuid, p_code text, p_device_id uuid, p_captured_at timestamptz default null)
returns jsonb language plpgsql security definer set search_path = '' as
$$
declare
  s public.students;
  v_status public.attendance_status;
  v_time timestamptz := coalesce(p_captured_at, now());
  v_day date := (coalesce(p_captured_at, now()) at time zone 'America/Bogota')::date;
  v_source text := case when p_captured_at is null then 'online' else 'offline' end;
  v_at timestamptz;
begin
  if public.my_role() is null then raise exception 'sin permiso'; end if;
  select status, registered_at into v_status, v_at from public.attendance
    where id = p_event_id and operator_id = auth.uid();
  if found then return jsonb_build_object('status', v_status, 'at', v_at); end if;

  select * into s from public.students where student_code = p_code;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  insert into public.devices (id, device_name) values (p_device_id, 'Equipo ' || left(p_device_id::text, 4))
    on conflict (id) do nothing;
  update public.devices set last_sync = now() where id = p_device_id and active;
  if not found then return jsonb_build_object('status', 'device_blocked'); end if;

  -- Hora del celular en el futuro o con más de 3 días: la revisa un administrador
  v_status := case
    when not s.active then 'rejected_inactive'
    when v_time > now() + interval '5 minutes' or v_time < now() - interval '3 days' then 'needs_review'
    else 'confirmed' end;
  begin
    insert into public.attendance values (p_event_id, s.id, v_day, v_time, now(), auth.uid(), p_device_id, v_status, v_source);
  exception when unique_violation then
    v_status := 'rejected_duplicate';
    insert into public.attendance values (p_event_id, s.id, v_day, v_time, now(), auth.uid(), p_device_id, v_status, v_source);
  end;
  select registered_at into v_at from public.attendance
    where student_id = s.id and service_date = v_day and status = 'confirmed';
  return jsonb_build_object('status', v_status, 'at', v_at);
end $$;
revoke all on function public.register_attendance(uuid, text, uuid, timestamptz) from public, anon;
grant execute on function public.register_attendance(uuid, text, uuid, timestamptz) to authenticated;
