import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from './AuthProvider';

/** Shows its children only to a signed-in user; anyone else goes to the login page (and comes back after). */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const loc = useLocation();
  if (loading)
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin" aria-label="Checking your login" />
      </div>
    );
  if (!session) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search + loc.hash }} />;
  return <>{children}</>;
}
