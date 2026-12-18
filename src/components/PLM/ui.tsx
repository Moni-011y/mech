import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { BadgeCheck, Factory, Lightbulb, Sparkles, type LucideIcon } from 'lucide-react';

/* Content building blocks for the PLM learning pages.
   Prose is capped at a comfortable reading width (.plm-prose); figures size themselves (see Panel). */

export function P({ children }: { children: ReactNode }) {
  return <p className="plm-prose text-[15.5px] leading-[1.75] text-slate-700">{children}</p>;
}

export function Def({ term, children }: { term?: string; children: ReactNode }) {
  return (
    <div className="plm-def plm-prose">
      {term && <div className="mb-1 font-mono text-[11px] font-extrabold uppercase tracking-[0.14em] text-blue-700">Definition · {term}</div>}
      <div className="text-[15.5px] font-semibold leading-relaxed text-[#0b2545]">{children}</div>
    </div>
  );
}

export function Key({ label = 'Important point', children }: { label?: string; children: ReactNode }) {
  return (
    <div className="plm-key plm-prose">
      <Lightbulb size={17} className="mt-0.5 flex-none text-amber-500" />
      <div className="text-[14.5px] leading-relaxed">
        <b>{label}: </b>
        {children}
      </div>
    </div>
  );
}

export function Example({ title = 'Industrial example', icon: Icon = Factory, children }: { title?: string; icon?: LucideIcon; children: ReactNode }) {
  return (
    <section className="plm-example">
      <div className="plm-example-head">
        <span className="grid h-6 w-6 place-items-center rounded-md bg-blue-600 text-white">
          <Icon size={13} />
        </span>
        {title}
      </div>
      <div className="space-y-2.5 px-4 pb-4 pt-1 sm:px-5">{children}</div>
    </section>
  );
}

export function List({ items, cols = 1 }: { items: ReactNode[]; cols?: 1 | 2 | 3 }) {
  const c = cols === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : cols === 2 ? 'sm:grid-cols-2' : '';
  return (
    <ul className={`plm-list grid max-w-[680px] gap-x-6 gap-y-1.5 text-[15px] text-slate-700 ${c}`}>
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  );
}

export function Steps({ items }: { items: ReactNode[] }) {
  return (
    <ol className="grid max-w-[680px] gap-1.5 sm:grid-cols-2">
      {items.map((x, i) => (
        <motion.li
          key={i}
          initial={{ opacity: 0, x: -6 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.04 }}
          className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2"
        >
          <span className="grid h-5 w-5 flex-none place-items-center rounded-md bg-blue-600 font-mono text-[11px] font-black text-white">{i + 1}</span>
          <span className="text-[14.5px] text-slate-700">{x}</span>
        </motion.li>
      ))}
    </ol>
  );
}

export function Table({ head, rows, note }: { head: string[]; rows: ReactNode[][]; note?: ReactNode }) {
  return (
    <div className="max-w-[680px] space-y-1.5">
      <div className="overflow-x-auto rounded-xl border border-[#d6e6fa] bg-white">
        <table className="w-full min-w-[360px] text-left text-[14.5px]">
          <thead>
            <tr className="bg-[#f3f8ff]">
              {head.map((h) => (
                <th key={h} className="px-4 py-2 font-mono text-[11.5px] font-extrabold uppercase tracking-wider text-[#1d4ed8]">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-slate-100 align-top">
                {r.map((c, j) => (
                  <td key={j} className={`px-4 py-2 ${j === 0 ? 'font-semibold text-slate-900' : 'text-slate-700'}`}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {note && <p className="text-[12.5px] italic text-slate-500">{note}</p>}
    </div>
  );
}

export function Role({ children }: { children: ReactNode }) {
  return (
    <div className="plm-prose flex items-start gap-3 rounded-xl border border-cyan-200 bg-white px-4 py-3">
      <span className="grid h-7 w-7 flex-none place-items-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-white">
        <Sparkles size={14} />
      </span>
      <div className="text-[14.5px] leading-relaxed text-slate-700">
        <b className="text-[#0b2545]">Role of PLM: </b>
        {children}
      </div>
    </div>
  );
}

export function Benefit({ children }: { children: ReactNode }) {
  return (
    <div className="plm-prose flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
      <BadgeCheck size={18} className="mt-0.5 flex-none text-emerald-600" />
      <div className="text-[14.5px] leading-relaxed text-emerald-900">
        <b>Benefit: </b>
        {children}
      </div>
    </div>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <h3 className="plm-h3">{children}</h3>;
}

/** compact icon tiles — a short label with an optional one-line note */
export function IconCards({ items }: { items: { icon: LucideIcon; title: string; text?: ReactNode }[]; cols?: 2 | 3 | 4 }) {
  const withText = items.some((x) => x.text);
  return (
    <div className={`grid max-w-[680px] gap-2 ${withText ? 'grid-cols-[repeat(auto-fill,minmax(210px,1fr))]' : 'grid-cols-[repeat(auto-fill,minmax(180px,1fr))]'}`}>
      {items.map((x, i) => (
        <motion.div
          key={x.title}
          initial={{ opacity: 0, y: 6 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.03 }}
          className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 transition-colors hover:border-blue-300"
        >
          <span className="grid h-7 w-7 flex-none place-items-center rounded-lg bg-blue-50 text-blue-600">
            <x.icon size={15} />
          </span>
          <span className="min-w-0">
            <span className="block text-[14px] font-bold leading-snug text-slate-900">{x.title}</span>
            {x.text && <span className="block text-[13px] leading-snug text-slate-500">{x.text}</span>}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

/** expandable item (advantages / disadvantages lists) */
export function Points({ items, tone = 'blue' }: { items: { title: string; body: ReactNode; example?: ReactNode }[]; tone?: 'blue' | 'red' }) {
  const ring = tone === 'red' ? 'bg-rose-50 text-rose-600 border-rose-200' : 'bg-blue-50 text-blue-700 border-blue-200';
  return (
    <div className="max-w-[680px] space-y-2">
      {items.map((x, i) => (
        <details key={x.title} className="group rounded-xl border border-slate-200 bg-white open:border-blue-200 open:shadow-[0_8px_24px_-18px_rgba(37,99,235,.5)]">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-2.5">
            <span className={`grid h-6 w-6 flex-none place-items-center rounded-md border font-mono text-[12px] font-black ${ring}`}>{i + 1}</span>
            <span className="flex-1 text-[15px] font-bold text-slate-900">{x.title}</span>
            <span className="text-slate-400 transition-transform group-open:rotate-90">›</span>
          </summary>
          <div className="space-y-2 border-t border-slate-100 px-4 py-3 text-[14.5px] leading-relaxed text-slate-700">
            <div>{x.body}</div>
            {x.example && (
              <div className="rounded-lg bg-slate-50 px-3 py-2 text-[14px]">
                <b className="text-[#0b2545]">Example: </b>
                {x.example}
              </div>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
