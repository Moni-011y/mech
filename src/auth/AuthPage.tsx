import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Lock, Mail, User, CircleCheck } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { authConfigured, USERNAME_RE, normUsername } from './supabase';

type Mode = 'login' | 'signup' | 'forgot' | 'reset';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const strong = (p: string) => p.length >= 8 && /[a-zA-Z]/.test(p) && /\d/.test(p);

function Field({ label, icon, ...rest }: { label: string; icon: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-700">{label}</span>
      <span className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
        <span className="text-slate-400">{icon}</span>
        <input {...rest} className="w-full bg-transparent py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400" />
      </span>
    </label>
  );
}

const TEXT: Record<Mode, { title: string; sub: string; button: string }> = {
  login: { title: 'Welcome back', sub: 'Log in with your email and password.', button: 'Log in' },
  signup: { title: 'Create your account', sub: 'Choose a display name (username), then sign up with your email and a password.', button: 'Create account' },
  forgot: { title: 'Reset your password', sub: 'Enter your account email and we will send you a link to choose a new password.', button: 'Send reset link' },
  reset: { title: 'Choose a new password', sub: 'Enter a new password for your account.', button: 'Save new password' },
};

export default function AuthPage({ mode }: { mode: Mode }) {
  const { session, loading, recovering, signIn, signUp, sendReset, setNewPassword } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from ?? '/';

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');

  // Signed-in users skip the login forms; the reset form needs the session the email link creates.
  if (!loading && session && mode !== 'reset') return <Navigate to={from} replace />;

  const userOk = USERNAME_RE.test(normUsername(username));
  const emailOk = EMAIL_RE.test(email.trim());
  const pwOk = strong(password);
  const t = TEXT[mode];
  const resetReady = mode === 'reset' && (recovering || Boolean(session));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    setDone('');
    if (mode === 'signup' && !userOk) return setErr('Username must be 3–20 characters: letters, numbers or _.');
    if ((mode === 'login' || mode === 'signup' || mode === 'forgot') && !emailOk) return setErr('Please enter a valid email address.');
    if (mode === 'signup' || mode === 'reset') {
      if (!pwOk) return setErr('Password needs at least 8 characters, including a letter and a number.');
      if (password !== confirm) return setErr('The two passwords do not match.');
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
        nav(from, { replace: true });
      } else if (mode === 'signup') {
        const { needsConfirm } = await signUp(username, email, password);
        if (needsConfirm) setDone(`Account created. We sent a confirmation link to ${email.trim()}: open it, then log in.`);
        else nav(from, { replace: true });
      } else if (mode === 'forgot') {
        await sendReset(email);
        setDone(`If an account uses ${email.trim()}, a reset link is on its way. Check your inbox (and spam folder).`);
      } else {
        await setNewPassword(password);
        nav('/', { replace: true });
      }
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const tabs = mode === 'login' || mode === 'signup';
  const pwToggle = (
    <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-[30px] rounded p-1 text-slate-400 hover:text-slate-700" aria-label={show ? 'Hide password' : 'Show password'}>
      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-blue-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <img src="/lasak-edu-logo.png" alt="Lasak Edu" className="h-12 w-auto" />
          <h1 className="text-xl font-extrabold text-slate-900">MECH INDUSTRIAL</h1>
          <p className="text-xs text-slate-500">CAD &amp; Mechanical Platform</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
          {tabs && (
            <div className="mb-5 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm font-semibold" role="tablist">
              <Link to="/login" state={loc.state} role="tab" aria-selected={mode === 'login'} className={`rounded-md py-2 text-center transition ${mode === 'login' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                Log in
              </Link>
              <Link to="/signup" state={loc.state} role="tab" aria-selected={mode === 'signup'} className={`rounded-md py-2 text-center transition ${mode === 'signup' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                Sign up
              </Link>
            </div>
          )}

          <h2 className="text-lg font-bold text-slate-900">{t.title}</h2>
          <p className="mb-4 text-xs text-slate-500">{t.sub}</p>

          {!authConfigured && (
            <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
              Login is not connected to its account server yet, so nobody can sign in. The site owner needs to add the Supabase settings.
            </p>
          )}

          {mode === 'reset' && !loading && !resetReady ? (
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
              This reset link is invalid or has expired. <Link to="/forgot-password" className="font-semibold underline">Request a new one</Link>.
            </p>
          ) : (
            <form onSubmit={submit} className="space-y-3" noValidate>
              {mode === 'signup' && (
                <>
                  <Field label="Username" icon={<User className="h-4 w-4" />} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="nickname" placeholder="e.g. monika_r" required autoFocus />
                  {username && !userOk && <p className="-mt-1 text-[11px] text-amber-700">3–20 characters: letters, numbers or _ (no spaces or dots).</p>}
                </>
              )}
              {mode !== 'reset' && (
                <Field label="Email" icon={<Mail className="h-4 w-4" />} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" required autoFocus={mode !== 'signup'} />
              )}
              {mode !== 'forgot' && (
                <div className="relative">
                  <Field label={mode === 'reset' ? 'New password' : 'Password'} icon={<Lock className="h-4 w-4" />} type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder={mode === 'login' ? '' : 'At least 8 characters'} required autoFocus={mode === 'reset'} />
                  {pwToggle}
                </div>
              )}
              {mode === 'login' && (
                <p className="-mt-1 text-right text-[11px]">
                  <Link to="/forgot-password" className="font-semibold text-blue-700 hover:underline">Forgot password?</Link>
                </p>
              )}
              {(mode === 'signup' || mode === 'reset') && (
                <>
                  <p className={`-mt-1 text-[11px] ${password && !pwOk ? 'text-amber-700' : 'text-slate-500'}`}>At least 8 characters, with a letter and a number.</p>
                  <Field label="Confirm password" icon={<Lock className="h-4 w-4" />} type={show ? 'text' : 'password'} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
                </>
              )}

              {err && <p className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700" role="alert">{err}</p>}
              {done && (
                <p className="flex gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800" role="status">
                  <CircleCheck className="h-4 w-4 shrink-0" /> {done}
                </p>
              )}

              <button type="submit" disabled={busy || !authConfigured} className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {t.button}
              </button>
            </form>
          )}

          <p className="mt-4 text-center text-xs text-slate-500">
            {mode === 'login' && (
              <>No account yet? <Link to="/signup" state={loc.state} className="font-semibold text-blue-700 hover:underline">Sign up</Link></>
            )}
            {mode === 'signup' && (
              <>Already have an account? <Link to="/login" state={loc.state} className="font-semibold text-blue-700 hover:underline">Log in</Link></>
            )}
            {(mode === 'forgot' || mode === 'reset') && (
              <Link to="/login" className="font-semibold text-blue-700 hover:underline">Back to log in</Link>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
