create type public.user_role as enum ('admin','operator');
create type public.attendance_status as enum ('confirmed','rejected_duplicate','rejected_inactive','needs_review');

create table public.grades (
  id bigint generated always as identity primary key,
  name text not null,
  academic_year int not null,
  active boolean not null default true,
  unique (name, academic_year)
);
create table public.students (
  id uuid primary key default gen_random_uuid(),
  student_code text not null unique check (student_code ~ '^[A-Za-z0-9-]+$'),
  first_name text not null,
  last_name text not null,
  grade_id bigint not null references public.grades,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.profiles (
  id uuid primary key references auth.users on delete restrict,
  full_name text not null,
  role public.user_role not null default 'operator',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.devices (
  id uuid primary key default gen_random_uuid(),
  device_name text not null,
  active boolean not null default true,
  last_sync timestamptz,
  created_at timestamptz not null default now()
);
create table public.attendance (
  id uuid primary key, -- UUID creado en el celular
  student_id uuid not null references public.students,
  service_date date not null,
  registered_at timestamptz not null,
  synced_at timestamptz not null default now(),
  operator_id uuid not null references public.profiles,
  device_id uuid not null references public.devices,
  status public.attendance_status not null,
  source text not null default 'online' check (source in ('online','offline'))
);
create unique index attendance_one_per_day on public.attendance (student_id, service_date) where status = 'confirmed';
create index on public.attendance (service_date);
create index on public.students (grade_id);

create table public.student_photos (
  student_id uuid primary key references public.students,
  storage_path text not null,
  updated_at timestamptz not null default now()
);
create table public.import_batches (
  id bigint generated always as identity primary key,
  filename text not null,
  total_rows int not null, imported_rows int not null, updated_rows int not null, error_rows int not null,
  created_by uuid not null references public.profiles,
  created_at timestamptz not null default now()
);
create table public.audit_logs (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles,
  action text not null, entity text not null, entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);

create function public.my_role() returns public.user_role
language sql stable security definer set search_path = '' as
$$ select role from public.profiles where id = (select auth.uid()) and active $$;

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as
$$ begin new.updated_at = now(); return new; end $$;
create trigger students_touch before update on public.students
for each row execute function public.touch_updated_at();

-- Permisos: nada para anónimos, nada se borra
revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update on public.grades, public.students, public.profiles, public.devices, public.student_photos to authenticated;
grant select, insert on public.import_batches, public.audit_logs to authenticated;
grant select on public.attendance to authenticated;
grant all on all tables in schema public to service_role;

do $$
declare t text;
begin
  foreach t in array array['grades','students','profiles','devices','attendance','student_photos','import_batches','audit_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format($p$create policy admin_all on public.%I to authenticated using (public.my_role() = 'admin') with check (public.my_role() = 'admin')$p$, t);
  end loop;
  foreach t in array array['grades','students','devices','student_photos'] loop
    execute format('create policy staff_read on public.%I for select to authenticated using (public.my_role() is not null)', t);
  end loop;
end $$;
create policy own_profile on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy own_attendance on public.attendance for select to authenticated
  using (public.my_role() is not null and operator_id = (select auth.uid()));

-- Fotos: bucket privado, máximo 100 KB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-photos','student-photos', false, 102400, array['image/webp','image/jpeg']);
create policy photos_read on storage.objects for select to authenticated
  using (bucket_id = 'student-photos' and public.my_role() is not null);
create policy photos_admin on storage.objects to authenticated
  using (bucket_id = 'student-photos' and public.my_role() = 'admin')
  with check (bucket_id = 'student-photos' and public.my_role() = 'admin');
