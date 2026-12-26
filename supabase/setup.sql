-- Mech Industrial: email + password accounts (with a unique username) on top of Supabase Auth.
-- Run once in the Supabase dashboard: SQL Editor > New query > paste this file > Run.
-- Log-in is email + password; the username chosen at sign-up is unique and shown in the site.
-- Also: Authentication > URL Configuration: Site URL = https://mech-tawny.vercel.app,
--       Redirect URLs: add https://mech-tawny.vercel.app/** and http://localhost:5173/** (for confirm and reset links).

-- One row per user, holding the unique username chosen at sign-up.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Users may read only their own profile; nobody can write through the API (the trigger below fills it).
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using (auth.uid() = id);

-- Create the profile when an account is created (username comes from the sign-up form).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, lower(new.raw_user_meta_data ->> 'username'));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Sign-up form: is this username still free?
create or replace function public.username_available(p_username text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select not exists (select 1 from public.profiles where username = lower(p_username));
$$;

-- Earlier versions exposed the account email for a username; that is no longer used.
drop function if exists public.login_email(text);

revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;
