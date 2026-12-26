import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase project settings come from the build environment (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY).
 * The anon key is a public key by design: what it may do is limited by the project's row-level security.
 * Never put the service_role key here.
 */
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export const authConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = authConfigured
  ? createClient(url!, anonKey!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

/** 3–20 characters: letters, digits, underscore (stored lower-case). */
export const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
export const normUsername = (u: string) => u.trim().toLowerCase();

