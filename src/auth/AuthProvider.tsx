import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, USERNAME_RE, normUsername } from './supabase';

interface AuthState {
  session: Session | null;
  /** true until the stored session has been checked */
  loading: boolean;
  /** true after the user opened a password-reset link: they must choose a new password */
  recovering: boolean;
  username: string | null;
  signUp: (username: string, email: string, password: string) => Promise<{ needsConfirm: boolean }>;
  signIn: (email: string, password: string) => Promise<void>;
  sendReset: (email: string) => Promise<void>;
  setNewPassword: (password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

/** Turns Supabase error text into something a student can act on. */
function friendly(msg: string): string {
  if (/invalid login credentials/i.test(msg)) return 'Wrong email or password.';
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first: open the link we sent you, then log in.';
  if (/already registered|already exists/i.test(msg)) return 'An account with this email already exists. Log in instead.';
  if (/email address .* is invalid|email_address_invalid|unable to validate email/i.test(msg)) return 'That email address is not valid. Please check it.';
  if (/password should be at least|weak password/i.test(msg)) return 'Password is too weak: use at least 8 characters with letters and numbers.';
  if (/should be different from the old/i.test(msg)) return 'Choose a password different from your old one.';
  if (/could not find the function|schema cache|PGRST202/i.test(msg)) return 'The account database is not set up yet: the site owner must run supabase/setup.sql in Supabase.';
  if (/rate limit|too many/i.test(msg)) return 'Too many attempts or emails. Please wait a while and try again.';
  if (/failed to fetch|network/i.test(msg)) return 'Could not reach the login server. Check your internet connection.';
  return msg;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const need = () => {
    if (!supabase) throw new Error('Login is not set up yet.');
    return supabase;
  };

  const signUp: AuthState['signUp'] = async (rawUser, email, password) => {
    const sb = need();
    const username = normUsername(rawUser);
    if (!USERNAME_RE.test(username)) throw new Error('Username must be 3–20 characters: letters, numbers or _.');
    const { data: free, error: e1 } = await sb.rpc('username_available', { p_username: username });
    if (e1) throw new Error(friendly(e1.message));
    if (!free) throw new Error('That username is taken. Please choose another.');
    const { data, error } = await sb.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { username }, emailRedirectTo: `${window.location.origin}/login` },
    });
    if (error) throw new Error(friendly(error.message));
    // Supabase hides "email already used" when confirmation is on: it returns a user with no identities.
    if (data.user && data.user.identities?.length === 0) throw new Error(friendly('already registered'));
    return { needsConfirm: !data.session };
  };

  const signIn: AuthState['signIn'] = async (email, password) => {
    const { error } = await need().auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error(friendly(error.message));
  };

  const sendReset: AuthState['sendReset'] = async (email) => {
    const { error } = await need().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    if (error) throw new Error(friendly(error.message));
  };

  const setNewPassword: AuthState['setNewPassword'] = async (password) => {
    const { error } = await need().auth.updateUser({ password });
    if (error) throw new Error(friendly(error.message));
    setRecovering(false);
  };

  const signOut = async () => {
    await supabase?.auth.signOut();
  };

  const username = (session?.user.user_metadata?.username as string | undefined) ?? null;
  return (
    <Ctx.Provider value={{ session, loading, recovering, username, signUp, signIn, sendReset, setNewPassword, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside <AuthProvider>');
  return v;
}
