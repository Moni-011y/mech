import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ArrowLeft, ArrowRight } from 'lucide-react';
import Navbar from '../../Navigation/Navbar';
import Footer from '../../Navigation/Footer';

// the "Bilateral Tolerance" introduction lives in the Types of Dimensional Tolerance section of the Dimensional Tolerance lesson
export const BILATERAL_HOME = '/standards/tolerance?lesson=types#types-of-dimensional-tolerance';

export interface Crumb {
  label: string;
  to?: string;
}

interface NavLink {
  to: string;
  label: string;
}

interface Props {
  crumbs: Crumb[];
  eyebrow: string;
  title: string;
  subtitle: string;
  back: NavLink;
  prev?: NavLink;
  next?: NavLink;
  children: ReactNode;
}

const navBtn =
  'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold border transition shadow-sm';

export default function BilateralLayout({ crumbs, eyebrow, title, subtitle, back, prev, next, children }: Props) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [title]);

  const lessonNav = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link to={back.to} className={`${navBtn} bg-white border-blue-200 text-blue-700 hover:bg-blue-50`}>
        <ArrowLeft size={16} /> {back.label}
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        {prev && (
          <Link to={prev.to} className={`${navBtn} bg-white border-slate-200 text-slate-700 hover:bg-slate-50`}>
            <ArrowLeft size={16} /> {prev.label}
          </Link>
        )}
        {next && (
          <Link to={next.to} className={`${navBtn} bg-blue-600 border-blue-600 text-white hover:bg-blue-700`}>
            {next.label} <ArrowRight size={16} />
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-sky-50 via-white to-blue-50 text-slate-900">
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500">
          {crumbs.map((c, i) => (
            <span key={c.label} className="flex items-center gap-1.5">
              {i > 0 && <ChevronRight size={13} className="text-slate-300" />}
              {c.to ? (
                <Link to={c.to} className="hover:text-blue-700 hover:underline">
                  {c.label}
                </Link>
              ) : (
                <span className="text-blue-700" aria-current="page">
                  {c.label}
                </span>
              )}
            </span>
          ))}
        </nav>

        <header className="space-y-2">
          <div className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-blue-600">{eyebrow}</div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 font-tech">{title}</h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-3xl">{subtitle}</p>
        </header>

        {children}

        {lessonNav}
      </main>

      <Footer />
    </div>
  );
}
