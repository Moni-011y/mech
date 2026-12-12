import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Info } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/*
 * Shared presentation kit for the redesigned project chapters (Reverse Engineering, Retrofitting).
 * Styles live in index.css under the .re-* classes; colours follow --color-accent per project.
 */

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeader({ eyebrow, title, subtitle, icon: Icon }: { eyebrow: string; title: string; subtitle?: string; icon: LucideIcon }) {
  return (
    <Reveal>
      <div className="flex items-start gap-4 sm:gap-5">
        <span className="re-head-icon hidden sm:flex">
          <Icon className="h-7 w-7" strokeWidth={2.2} />
        </span>
        <div className="min-w-0">
          <span className="re-eyebrow">{eyebrow}</span>
          <h2 className="mt-3 text-[clamp(1.575rem,2.88vw,2.025rem)] font-black leading-[1.15] tracking-tight text-slate-900">{title}</h2>
          <span aria-hidden className="mt-3 block h-1 w-20 rounded-full bg-gradient-to-r from-[var(--color-accent)] to-transparent" />
          {subtitle && <p className="mt-3 text-[clamp(0.9rem,1.08vw,1.012rem)] text-slate-600">{subtitle}</p>}
        </div>
      </div>
    </Reveal>
  );
}

export function IconTile({ children, size = 'md' }: { children: ReactNode; size?: 'md' | 'lg' | 'xl' }) {
  // paired emoji icons (e.g. 📄❌) get a smaller glyph size so they stay on one line
  const pair = typeof children === 'string' && [...children.replace(/\uFE0F/g, '')].length > 1;
  const box = size === 'xl' ? 'h-20 w-20 rounded-3xl' : size === 'lg' ? 'h-16 w-16 rounded-2xl' : 'h-14 w-14 rounded-2xl';
  const glyph = size === 'xl' ? (pair ? 'text-[1.7rem]' : 'text-[2.6rem]') : size === 'lg' ? (pair ? 'text-[1.35rem]' : 'text-[2rem]') : pair ? 'text-[1.1rem]' : 'text-[1.6rem]';
  return <span className={`re-tile flex shrink-0 items-center justify-center whitespace-nowrap leading-none tracking-[-0.08em] ${box} ${glyph}`}>{children}</span>;
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 text-[clamp(0.956rem,1.17vw,1.069rem)] leading-[1.75] text-slate-700" style={{ borderLeft: '4px solid var(--color-accent)' }}>
      {children}
    </div>
  );
}

export function Caption({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-[clamp(0.855rem,0.99vw,0.927rem)] font-medium leading-relaxed text-slate-500">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" />
      <span>{children}</span>
    </p>
  );
}

export function ToggleBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-[12px] px-3.5 py-2 font-mono text-[12.5px] font-bold transition ${
        active ? 'bg-[var(--color-accent)] text-white shadow-md' : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300'
      }`}
    >
      {children}
    </button>
  );
}

