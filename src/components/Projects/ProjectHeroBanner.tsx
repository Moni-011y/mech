import type { ReactNode } from 'react';

/**
 * Chapter banner shared by every project view. Colours come from --color-accent, which the
 * Projects page sets per project, so each chapter gets its own identity with one component.
 */
export default function ProjectHeroBanner({
  num,
  chapter,
  title,
  tagline,
  children,
  size = 'default',
}: {
  num: string;
  chapter: string;
  title: string;
  tagline?: string;
  children: ReactNode;
  /** 'lg' = larger, more readable title and definition (used by the Reverse Engineering chapter) */
  size?: 'default' | 'lg';
}) {
  const lg = size === 'lg';
  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0a1628] p-6 text-white shadow-[0_30px_60px_-30px_rgba(10,22,40,0.65)] sm:p-10">
      {/* accent glows */}
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-40 blur-3xl"
        style={{ background: 'var(--color-accent)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full opacity-20 blur-3xl"
        style={{ background: 'var(--color-accent)' }}
      />
      {/* blueprint grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.9) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      {/* oversized chapter number */}
      <span className="pointer-events-none absolute -right-2 -top-6 select-none font-tech text-[9rem] font-black leading-none text-white/[0.05] sm:text-[13rem]">
        {num}
      </span>

      <div className="relative space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-[11px] font-bold tracking-wider text-white"
            style={{ background: 'color-mix(in srgb, var(--color-accent) 35%, transparent)', border: '1px solid color-mix(in srgb, var(--color-accent) 70%, transparent)' }}
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            {chapter}
          </span>
          <span className="font-mono text-[11px] tracking-wider text-white/50">MECHANICAL INDUSTRIAL BOOK</span>
        </div>

        <div className="space-y-2">
          <h1 className={`font-tech font-black tracking-tight ${lg ? 'text-[clamp(1.89rem,3.96vw,2.925rem)] leading-[1.08]' : 'text-3xl sm:text-5xl'}`}>
            <span style={{ color: 'color-mix(in srgb, var(--color-accent) 55%, white)' }}>{num}</span>
            <span className="mx-3 text-white/30">/</span>
            {title}
          </h1>
          {tagline && <p className={`font-medium text-white/75 ${lg ? 'text-[clamp(1.012rem,1.44vw,1.238rem)]' : 'text-base sm:text-lg'}`}>“{tagline}”</p>}
        </div>

        <div
          className={`max-w-4xl rounded-2xl border border-white/10 bg-white/[0.06] text-white/80 ${lg ? 'p-5 text-[clamp(0.956rem,1.215vw,1.125rem)] leading-[1.75] sm:p-7' : 'p-4 text-sm leading-relaxed sm:p-5'} [&_strong]:text-white [&_.border-t]:border-white/10`}
          style={{ borderLeft: '3px solid var(--color-accent)' }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
