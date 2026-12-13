create function public.register_attendance(p_event_id uuid, p_code text, p_device_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as
$$
declare
  s public.students;
  v_status public.attendance_status := 'confirmed';
  v_today date := (now() at time zone 'America/Bogota')::date;
  v_at timestamptz;
begin
  if public.my_role() is null then raise exception 'sin permiso'; end if;

  -- Reintento del mismo evento: responder lo que ya pasó
  select status, registered_at into v_status, v_at from public.attendance
    where id = p_event_id and operator_id = auth.uid();
  if found then return jsonb_build_object('status', v_status, 'at', v_at); end if;
  v_status := 'confirmed';

  select * into s from public.students where student_code = p_code;
  if not found then return jsonb_build_object('status', 'not_found'); end if;

  insert into public.devices (id, device_name) values (p_device_id, 'Equipo ' || left(p_device_id::text, 4))
    on conflict (id) do nothing;
  update public.devices set last_sync = now() where id = p_device_id and active;
  if not found then return jsonb_build_object('status', 'device_blocked'); end if;

  if not s.active then v_status := 'rejected_inactive'; end if;
  begin
    insert into public.attendance (id, student_id, service_date, registered_at, operator_id, device_id, status)
    values (p_event_id, s.id, v_today, now(), auth.uid(), p_device_id, v_status);
  exception when unique_violation then
    v_status := 'rejected_duplicate';
    insert into public.attendance (id, student_id, service_date, registered_at, operator_id, device_id, status)
    values (p_event_id, s.id, v_today, now(), auth.uid(), p_device_id, v_status);
  end;

  select registered_at into v_at from public.attendance
    where student_id = s.id and service_date = v_today and status = 'confirmed';
  return jsonb_build_object('status', v_status, 'at', v_at);
end $$;
revoke all on function public.register_attendance(uuid, text, uuid) from public, anon;
grant execute on function public.register_attendance(uuid, text, uuid) to authenticated;
