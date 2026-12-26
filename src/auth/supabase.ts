import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase project settings. The URL and the publishable (anon) key are public by design: they ship in the browser
 * bundle anyway, and what they may do is limited by the project's row-level security. Build-time env vars
 * (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) override these defaults. Never put the service_role / secret key here.
 */
const DEFAULT_URL = 'https://xxdgarfqppxwrjwnsswq.supabase.co';
const DEFAULT_PUBLISHABLE_KEY = 'sb_publishable_j98KkHU2Lt3sz45GzCGsbQ_xCwMq3Dw';
const url = ((import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_URL).trim();
const anonKey = ((import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || DEFAULT_PUBLISHABLE_KEY).trim();

export const authConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = authConfigured
  ? createClient(url!, anonKey!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

/** 3–20 characters: letters, digits, underscore (stored lower-case). */
export const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
export const normUsername = (u: string) => u.trim().toLowerCase();

