-- Mech Industrial: let several accounts use the same username. Only the email must be unique
-- (Supabase Auth already enforces that). Run once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Safe to run more than once.

alter table public.profiles drop constraint if exists profiles_username_key;
drop index if exists public.profiles_username_key;

-- (The old username_available function is left in place, so the site keeps working whether or not
--  the new sign-up page has been deployed yet. setup.sql removes it on a fresh install.)
