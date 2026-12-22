import { motion } from 'framer-motion';
import {
  Database,
  GitBranch,
  ListTree,
  Recycle,
  Zap,
  Users,
  Route,
  IndianRupee,
  GraduationCap,
  Plug,
  FolderInput,
  UserX,
  Wrench,
  ThumbsUp,
  ThumbsDown,
  Scale,
  Check,
  type LucideIcon,
} from 'lucide-react';

/* 5.1 Advantages and disadvantages of PDM on one page: two columns of cards, a head-to-head summary,
   a balance and the chapter's conclusion. Wording follows the PDM notes (chapters 2–5). */

type Item = { icon: LucideIcon; title: string; text: string };

const PROS: Item[] = [
  { icon: Database, title: 'Centralized, searchable data', text: 'Every model, drawing and document lives in one secure vault, found in seconds by number, name or property.' },
  { icon: GitBranch, title: 'Controlled revisions and approvals', text: 'Check-in/check-out, revisions and workflows make sure only approved, released data is used.' },
  { icon: ListTree, title: 'Accurate BOM information', text: 'The BOM comes from the CAD assembly, so parts and quantities always match the design.' },
  { icon: Recycle, title: 'Reuse of existing designs', text: 'Engineers find and reuse proven parts instead of drawing the same part again.' },
  { icon: Zap, title: 'Faster engineering changes', text: 'Where-used and ECR/ECO workflows show the impact of a change and push it through quickly.' },
  { icon: Users, title: 'Better collaboration', text: 'Design, manufacturing, purchase, quality and service work from the same correct revision.' },
  { icon: Route, title: 'Traceability', text: 'A full history of who changed what, when and why — for every part and document.' },
];

const CONS: Item[] = [
  { icon: IndianRupee, title: 'Initial cost', text: 'Licenses, servers and setup may be expensive for a small company.' },
  { icon: GraduationCap, title: 'Training', text: 'Engineers must learn check-in, check-out and workflows.' },
  { icon: Plug, title: 'Implementation', text: 'Connecting PDM with CAD and ERP systems can be complex.' },
  { icon: FolderInput, title: 'Data migration', text: 'Old files may have duplicates or missing information.' },
  { icon: UserX, title: 'Resistance to change', text: 'Some users prefer their own local folders.' },
  { icon: Wrench, title: 'Maintenance', text: 'Administration, backups and upgrades are required.' },
];

const PAIRS: [string, string][] = [
  ['Centralized data', 'Initial investment'],
  ['Revision control', 'Training needs'],
  ['Better collaboration', 'Implementation effort'],
  ['Design reuse', 'Data migration'],
  ['Traceability', 'Ongoing maintenance'],
];

const fade = (i: number) => ({
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-40px' },
  transition: { duration: 0.35, delay: i * 0.06 },
});

function Card({ item, i, good }: { item: Item; i: number; good: boolean }) {
  const I = item.icon;
  return (
    <motion.li
      {...fade(i)}
      className={`group relative flex gap-3 overflow-hidden rounded-2xl border bg-white p-3.5 shadow-[0_1px_0_rgba(15,23,42,0.04)] transition-shadow hover:shadow-md ${
        good ? 'border-emerald-100 hover:border-emerald-200' : 'border-rose-100 hover:border-rose-200'
      }`}
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${good ? 'bg-emerald-400' : 'bg-rose-400'}`} />
      <span
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${good ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}
      >
        <I size={19} strokeWidth={2.2} />
      </span>
      <div className="min-w-0">
        <div className="text-[14.5px] font-extrabold leading-snug text-[#0b2545]">{item.title}</div>
        <p className="mt-0.5 text-[13px] leading-relaxed text-slate-600">{item.text}</p>
      </div>
    </motion.li>
  );
}

function Column({ good }: { good: boolean }) {
  const items = good ? PROS : CONS;
  const Icon = good ? ThumbsUp : ThumbsDown;
  return (
    <section
      className={`rounded-3xl border p-4 sm:p-5 ${
        good ? 'border-emerald-200/70 bg-gradient-to-b from-emerald-50/80 to-white' : 'border-rose-200/70 bg-gradient-to-b from-rose-50/80 to-white'
      }`}
    >
      <header className="mb-4 flex items-center gap-3">
        <span className={`grid h-11 w-11 place-items-center rounded-2xl text-white shadow-sm ${good ? 'bg-emerald-500' : 'bg-rose-500'}`}>
          <Icon size={20} strokeWidth={2.4} />
        </span>
        <div>
          <div className={`font-mono text-[11px] font-bold uppercase tracking-[0.14em] ${good ? 'text-emerald-600' : 'text-rose-600'}`}>
            {items.length} {good ? 'gains' : 'costs'}
          </div>
          <h3 className="text-[19px] font-black text-[#0b2545]">{good ? 'Advantages' : 'Disadvantages'}</h3>
        </div>
      </header>
      <ul className="space-y-2.5">
        {items.map((it, i) => (
          <Card key={it.title} item={it} i={i} good={good} />
        ))}
      </ul>
    </section>
  );
}

function Balance() {
  return (
    <motion.div {...fade(0)} className="mx-auto w-full max-w-[340px]">
      <svg viewBox="0 0 320 170" className="w-full" role="img" aria-label="A balance tipping towards the advantages">
        <defs>
          <linearGradient id="pc-g" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#34d399" />
            <stop offset="1" stopColor="#059669" />
          </linearGradient>
          <linearGradient id="pc-r" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#fb7185" />
            <stop offset="1" stopColor="#e11d48" />
          </linearGradient>
        </defs>
        <path d="M160 46 L132 150 H188 Z" fill="#cbd5e1" />
        <rect x="112" y="150" width="96" height="10" rx="5" fill="#94a3b8" />
        <motion.g
          initial={{ rotate: 0 }}
          whileInView={{ rotate: -9 }}
          viewport={{ once: true }}
          transition={{ type: 'spring', stiffness: 40, damping: 7, delay: 0.3 }}
          style={{ transformOrigin: '160px 46px' }}
        >
          <rect x="34" y="42" width="252" height="8" rx="4" fill="#0b2545" />
          <line x1="58" y1="50" x2="58" y2="84" stroke="#64748b" strokeWidth="2" />
          <line x1="262" y1="50" x2="262" y2="84" stroke="#64748b" strokeWidth="2" />
          <path d="M18 84 H98 Q92 112 58 112 Q24 112 18 84 Z" fill="url(#pc-g)" />
          <path d="M222 84 H302 Q296 112 262 112 Q228 112 222 84 Z" fill="url(#pc-r)" />
          <text x="58" y="104" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">
            Gains
          </text>
          <text x="262" y="104" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">
            Effort
          </text>
        </motion.g>
        <circle cx="160" cy="46" r="7" fill="#0ea5e9" stroke="#fff" strokeWidth="3" />
      </svg>
    </motion.div>
  );
}

export default function ProsCons() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <Column good />
        <Column good={false} />
      </div>

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
        <header className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
          <Scale size={17} className="text-sky-600" />
          <h3 className="text-[15px] font-black text-[#0b2545]">Head to head</h3>
        </header>
        <div className="grid items-center gap-5 p-4 sm:p-5 md:grid-cols-[1fr_auto]">
          <ul className="space-y-2">
            {PAIRS.map(([a, b], i) => (
              <motion.li key={a} {...fade(i)} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-[13.5px] font-bold">
                <span className="flex items-center justify-end gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-right text-emerald-800">
                  {a} <Check size={14} className="shrink-0 text-emerald-500" />
                </span>
                <span className="font-mono text-[10px] font-black uppercase tracking-wider text-slate-400">vs</span>
                <span className="rounded-xl bg-rose-50 px-3 py-2 text-rose-800">{b}</span>
              </motion.li>
            ))}
          </ul>
          <Balance />
        </div>
      </section>

      <motion.section
        {...fade(0)}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b2545] via-[#13315c] to-[#0e7490] p-5 text-white sm:p-6"
      >
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-400/20 blur-2xl" />
        <div className="relative">
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-200">Important conclusion</div>
          <p className="mt-2 max-w-3xl text-[16px] font-semibold leading-relaxed">
            PDM is not simply a software purchase. Its success depends on clear rules, clean data, trained people, and proper planning.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {['Clear rules', 'Clean data', 'Trained people', 'Proper planning'].map((s) => (
              <span key={s} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[12.5px] font-bold ring-1 ring-white/20">
                <Check size={13} className="text-emerald-300" /> {s}
              </span>
            ))}
          </div>
        </div>
      </motion.section>
    </div>
  );
}
