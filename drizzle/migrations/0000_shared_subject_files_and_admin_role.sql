create type public.app_role as enum ('admin', 'moderator', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles
  for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;

create table public.subject_files (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  kind text not null check (kind in ('exam', 'worksheet')),
  title text not null,
  file_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null default 0,
  uploaded_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create index subject_files_subject_idx on public.subject_files (subject);
grant select on public.subject_files to anon, authenticated;
grant insert, delete on public.subject_files to authenticated;
grant all on public.subject_files to service_role;
alter table public.subject_files enable row level security;
create policy "Anyone can view subject files" on public.subject_files
  for select to anon, authenticated using (true);
create policy "Admins can add subject files" on public.subject_files
  for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete subject files" on public.subject_files
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

create policy "Anyone can read subject files objects" on storage.objects
  for select to anon, authenticated using (bucket_id = 'subject-files');
create policy "Admins can upload subject files objects" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'subject-files' and public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete subject files objects" on storage.objects
  for delete to authenticated
  using (bucket_id = 'subject-files' and public.has_role(auth.uid(), 'admin'));

do $$
begin
  if exists (select 1 from pg_policies where roles && array['public', 'anon']::name[] and concat(qual, ' ', with_check) ~ '(^|[^A-Za-z0-9_.]|public\.)has_role\(') then
    raise exception 'a policy that calls has_role still applies to anon: add to authenticated before this revoke';
  end if;
end $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;