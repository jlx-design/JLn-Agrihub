-- Security hardening: sign-in lockout, admin email 2FA, function role.
-- (Applied live. Replace <PASSWORD> if you ever re-create the guard role.)
create table if not exists public.admin_2fa (user_id uuid primary key, verified_until timestamptz, fails int not null default 0, locked_until timestamptz, last_sent timestamptz, updated_at timestamptz not null default now());
create table if not exists public.login_guard (email text primary key, fails int not null default 0, first_fail timestamptz not null default now(), locked_until timestamptz);
create table if not exists public.security_flags (key text primary key, enabled boolean not null default false);
alter table public.admin_2fa enable row level security;
alter table public.login_guard enable row level security;
alter table public.security_flags enable row level security;
revoke all on public.admin_2fa, public.login_guard, public.security_flags from public, anonymous, authenticated;
-- create role jln_fn login password '<PASSWORD>';
grant usage on schema public to jln_fn;
grant select, insert, update, delete on public.admin_2fa, public.login_guard to jln_fn;
grant usage on schema neon_auth to jln_fn;
grant select (id, email) on neon_auth."user" to jln_fn;
grant update (banned, "banReason", "banExpires") on neon_auth."user" to jln_fn;
create policy fn_all_2fa on public.admin_2fa for all to jln_fn using (true) with check (true);
create policy fn_all_guard on public.login_guard for all to jln_fn using (true) with check (true);
create or replace function public.admin_2fa_ok() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_2fa where user_id::text = auth.user_id()::text and verified_until > now()) $$;
revoke all on function public.admin_2fa_ok() from public, anonymous;
grant execute on function public.admin_2fa_ok() to authenticated;
insert into public.security_flags(key, enabled) values ('admin_2fa', false) on conflict (key) do nothing;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.user_id() and role = 'admin' and account_status = 'active')
     and (not coalesce((select enabled from public.security_flags where key = 'admin_2fa'), false) or public.admin_2fa_ok()) $$;
-- Turn server-side enforcement on:  update public.security_flags set enabled = true where key = 'admin_2fa';
