-- Privacidade do Nosso-tempo: contas autorizadas, dispositivos e Correio do Pestinha.
-- Execute no SQL Editor do projeto Supabase depois de criá-lo.
-- Novas contas começam SEM autorização. Um administrador precisa aprová-las.

create table if not exists public.site_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  is_authorized boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.authorized_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  passkey_id text,
  device_label text not null check (char_length(device_label) between 1 and 80),
  platform text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz,
  revoked_at timestamptz,
  constraint authorized_devices_passkey_id_unique unique (passkey_id)
);

create table if not exists public.pestinha_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint pestinha_messages_not_self check (sender_id <> recipient_id)
);

create index if not exists pestinha_messages_recipient_created
  on public.pestinha_messages (recipient_id, created_at desc);

-- Cria um perfil bloqueado automaticamente para cada conta criada no Auth.
create or replace function public.handle_new_site_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.site_profiles (user_id, display_name, is_authorized)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Visitante'
    ),
    false
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_site_profile on auth.users;
create trigger on_auth_user_created_site_profile
  after insert on auth.users
  for each row execute function public.handle_new_site_user();

create or replace function public.is_authorized_site_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.site_profiles p
    where p.user_id = (select auth.uid())
      and p.is_authorized = true
  );
$$;

revoke all on function public.is_authorized_site_member() from public;
grant execute on function public.is_authorized_site_member() to authenticated;

alter table public.site_profiles enable row level security;
alter table public.authorized_devices enable row level security;
alter table public.pestinha_messages enable row level security;

create policy "authorized members can read their own profile"
  on public.site_profiles for select to authenticated
  using (user_id = (select auth.uid()) and public.is_authorized_site_member());

create policy "authorized members can read own devices"
  on public.authorized_devices for select to authenticated
  using (user_id = (select auth.uid()) and public.is_authorized_site_member());

create policy "authorized members can register own devices"
  on public.authorized_devices for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_authorized_site_member());

create policy "authorized members can update own devices"
  on public.authorized_devices for update to authenticated
  using (user_id = (select auth.uid()) and public.is_authorized_site_member())
  with check (user_id = (select auth.uid()) and public.is_authorized_site_member());

create policy "authorized members can read messages addressed to them or sent by them"
  on public.pestinha_messages for select to authenticated
  using (
    public.is_authorized_site_member()
    and (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()))
  );

create policy "authorized members can send messages"
  on public.pestinha_messages for insert to authenticated
  with check (
    public.is_authorized_site_member()
    and sender_id = (select auth.uid())
    and recipient_id <> (select auth.uid())
    and char_length(body) between 1 and 2000
  );

create policy "recipients can mark their messages as read"
  on public.pestinha_messages for update to authenticated
  using (recipient_id = (select auth.uid()) and public.is_authorized_site_member())
  with check (recipient_id = (select auth.uid()) and public.is_authorized_site_member());

-- Não há políticas de INSERT/UPDATE/DELETE para site_profiles:
-- aprovação e revogação de acesso são tarefas administrativas no Dashboard.
