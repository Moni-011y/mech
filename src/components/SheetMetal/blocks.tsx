import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronDown, Factory, Lightbulb, Sparkles, Target } from 'lucide-react';

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -60px 0px' }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay }}
    >
      {children}
    </motion.div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return (
    <div className="sm-label">
      <i />
      {children}
    </div>
  );
}

/**
 * One learning topic, always in the same order:
 * concept → explanation → why it matters → diagram / 3D → formula → worked example → industry → takeaway
 */
export function Topic({
  id,
  num,
  title,
  intro,
  explain,
  why,
  visual,
  formula,
  example,
  application,
  takeaway,
  more,
  exampleLabel = 'Step-by-step calculation',
  titleLink,
}: {
  id: string;
  num: string;
  title: string;
  intro: ReactNode;
  explain?: ReactNode;
  why?: ReactNode;
  visual?: ReactNode;
  formula?: ReactNode;
  example?: ReactNode;
  application?: ReactNode;
  takeaway: ReactNode;
  more?: { title: string; body: ReactNode };
  exampleLabel?: string;
  /** makes the topic title open a dedicated lesson page */
  titleLink?: string;
}) {
  return (
    <section id={id} data-topic={id} className="sm-topic">
      <Reveal>
        <article className="sm-card sm-glow p-5 sm:p-7 space-y-5">
          <header className="space-y-1.5">
            <div className="sm-topic-num">TOPIC {num}</div>
            <h3 className="sm-topic-title">
              {titleLink ? (
                <Link to={titleLink} className="group inline-flex items-center gap-2 hover:text-blue-700">
                  {title}
                  <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white transition group-hover:bg-blue-700">Open lesson →</span>
                </Link>
              ) : (
                title
              )}
            </h3>
            <div className="sm-lead !text-[clamp(1rem,1.15vw,1.08rem)] !text-slate-700">{intro}</div>
          </header>

          {explain && (
            <div className="space-y-2">
              <Label>Engineering explanation</Label>
              <div className="sm-lead space-y-2">{explain}</div>
            </div>
          )}

          {why && (
            <div className="sm-why">
              <div className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-wider text-sky-700">
                <Target size={15} /> Why this matters
              </div>
              <div className="mt-1 text-[15px] leading-relaxed text-slate-700">{why}</div>
            </div>
          )}

          {visual && <div>{visual}</div>}

          {formula && (
            <div className="space-y-2">
              <Label>Engineering formula</Label>
              {formula}
            </div>
          )}

          {example && (
            <div className="space-y-2">
              <Label>{exampleLabel}</Label>
              {example}
            </div>
          )}

          {more && <Expand title={more.title}>{more.body}</Expand>}

          {application && (
            <div className="sm-app">
              <div className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-wider text-blue-700">
                <Factory size={15} /> Industrial application
              </div>
              <div className="mt-1 text-[15px] leading-relaxed text-slate-700">{application}</div>
            </div>
          )}

          <div className="sm-takeaway">
            <Lightbulb size={20} className="mt-0.5 flex-none text-amber-300" />
            <div className="text-[15px] leading-relaxed">
              <b>Key takeaway · </b>
              {takeaway}
            </div>
          </div>
        </article>
      </Reveal>
    </section>
  );
}

export function Expand({ title, children, open: initial = false }: { title: string; children: ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/60">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left" aria-expanded={open}>
        <span className="flex items-center gap-2 text-[15px] font-extrabold text-slate-800">
          <Sparkles size={16} className="text-blue-600" />
          {title}
        </span>
        <ChevronDown size={18} className={`text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-4 pb-4 text-[15px] leading-relaxed text-slate-700 sm-fade">{children}</div>}
    </div>
  );
}

export function Formula({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div>
      <div className="sm-formula">{children}</div>
      {note && <div className="mt-2 text-[13.5px] leading-relaxed text-slate-600">{note}</div>}
    </div>
  );
}

export function Calc({ given, steps, answer }: { given: string[]; steps: string[]; answer: string }) {
  return (
    <div className="grid gap-3 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <div className="sm-calc">
        <div className="bg-slate-50 px-4 py-2 text-[12px] font-extrabold uppercase tracking-wider text-slate-500">Given</div>
        {given.map((g) => (
          <div key={g} className="sm-calc-row">
            <span className="text-blue-600">•</span>
            {g}
          </div>
        ))}
      </div>
      <div className="sm-calc">
        <div className="bg-slate-50 px-4 py-2 text-[12px] font-extrabold uppercase tracking-wider text-slate-500">Solution</div>
        {steps.map((s, i) => (
          <div key={i} className="sm-calc-row">
            <span className="sm-calc-n">{i + 1}</span>
            {s}
          </div>
        ))}
        <div className="sm-calc-row sm-answer">
          <span className="sm-calc-n !bg-emerald-100 !text-emerald-700">✓</span>
          {answer}
        </div>
      </div>
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  unit = 'mm',
  onChange,
  digits = 1,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (v: number) => void;
  digits?: number;
}) {
  return (
    <label className="sm-field">
      <span className="sm-field-top">
        {label}
        <b>
          {value.toFixed(digits)}
          {unit ? ` ${unit}` : ''}
        </b>
      </span>
      <input className="sm-range" type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} />
    </label>
  );
}

export function Stat({ label, value, tone = 'blue' }: { label: string; value: string; tone?: 'blue' | 'ink' | 'green' | 'amber' | 'red' }) {
  const c = { blue: 'text-blue-700', ink: 'text-slate-900', green: 'text-emerald-700', amber: 'text-amber-700', red: 'text-red-600' }[tone];
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
      <div className="text-[11.5px] font-extrabold uppercase tracking-wider text-slate-500">{label}</div>
      <div className={`font-mono text-[17px] font-extrabold ${c}`}>{value}</div>
    </div>
  );
}
