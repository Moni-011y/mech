import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

interface Props {
  to: string;
  badge: string;
  title: string;
  example: string;
  features: string[];
  maxLabel: string;
  minLabel: string;
  buttonLabel: string;
  upper: number;
  lower: number;
  accent: 'blue' | 'amber';
}

// tiny static preview of the tolerance zone, drawn with the real deviation ratio
function ZonePreview({ upper, lower }: { upper: number; lower: number }) {
  const scale = 42 / Math.max(upper, lower);
  const y0 = 56;
  return (
    <svg viewBox="0 0 240 112" className="w-full h-28" aria-hidden="true">
      <rect width="240" height="112" rx="12" fill="#f4f8ff" />
      <rect x="30" y={y0 - upper * scale} width="180" height={(upper + lower) * scale} fill="#FACC15" opacity="0.45" />
      <rect x="30" y={y0 - upper * scale} width="180" height={(upper + lower) * scale} fill="none" stroke="#B7860B" strokeWidth="1.5" strokeDasharray="5 3" />
      <line x1="16" y1={y0} x2="224" y2={y0} stroke="#2563eb" strokeWidth="2.5" />
      <circle cx="120" cy={y0} r="4.5" fill="#16C66A" stroke="#fff" strokeWidth="1.5" />
      <line x1="70" y1={y0} x2="70" y2={y0 - upper * scale + 5} stroke="#1e3a8a" strokeWidth="2" />
      <polygon points={`70,${y0 - upper * scale} 66,${y0 - upper * scale + 7} 74,${y0 - upper * scale + 7}`} fill="#1e3a8a" />
      <line x1="170" y1={y0} x2="170" y2={y0 + lower * scale - 5} stroke="#1e3a8a" strokeWidth="2" />
      <polygon points={`170,${y0 + lower * scale} 166,${y0 + lower * scale - 7} 174,${y0 + lower * scale - 7}`} fill="#1e3a8a" />
    </svg>
  );
}

export default function BilateralTypeCard({
  to,
  badge,
  title,
  example,
  features,
  maxLabel,
  minLabel,
  buttonLabel,
  upper,
  lower,
  accent,
}: Props) {
  const accentCls =
    accent === 'blue'
      ? { chip: 'bg-blue-50 text-blue-700 border-blue-200', btn: 'bg-blue-600 group-hover:bg-blue-700', ring: 'hover:border-blue-400 hover:shadow-blue-200/70' }
      : { chip: 'bg-amber-50 text-amber-700 border-amber-200', btn: 'bg-amber-500 group-hover:bg-amber-600', ring: 'hover:border-amber-400 hover:shadow-amber-200/70' };

  return (
    <Link
      to={to}
      className={`group block bg-white border border-blue-100 rounded-3xl p-6 sm:p-7 shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl ${accentCls.ring} focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300`}
    >
      <span className={`inline-block text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${accentCls.chip}`}>
        {badge}
      </span>
      <h3 className="mt-3 text-xl sm:text-2xl font-black text-slate-900 font-tech">{title}</h3>
      <div className="mt-2 text-lg sm:text-xl font-mono font-extrabold text-blue-700">{example}</div>

      <div className="mt-4">
        <ZonePreview upper={upper} lower={lower} />
      </div>

      <ul className="mt-4 space-y-2">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm text-slate-700">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-500" />
            <span>{f}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl bg-slate-50 border border-slate-200 py-2">
          <div className="text-[10px] font-semibold text-slate-500 uppercase">Maximum</div>
          <div className="text-sm font-mono font-extrabold text-slate-900">{maxLabel}</div>
        </div>
        <div className="rounded-xl bg-slate-50 border border-slate-200 py-2">
          <div className="text-[10px] font-semibold text-slate-500 uppercase">Minimum</div>
          <div className="text-sm font-mono font-extrabold text-slate-900">{minLabel}</div>
        </div>
      </div>

      <span className={`mt-5 flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white transition-colors ${accentCls.btn}`}>
        {buttonLabel} <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
      </span>
    </Link>
  );
}
