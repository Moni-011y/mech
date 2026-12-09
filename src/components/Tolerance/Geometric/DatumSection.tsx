import { useState } from 'react';
import { Pause, Play, RefreshCw } from 'lucide-react';
import { GdtViewport, btn, useGdtAnimation } from './GdtDemo';
import { DatumScene } from './scenes/datumScene';
import type { Highlight } from './scenes/common';

const DATUMS = [
  { id: 'A', name: 'Datum A — Primary', color: 'bg-sky-500', text: 'The largest, most stable surface. The part rests on it — 3 contact points lock 3 degrees of freedom.' },
  { id: 'B', name: 'Datum B — Secondary', color: 'bg-emerald-500', text: 'Perpendicular to A. Two contact points stop the part sliding and turning in the plane of A.' },
  { id: 'C', name: 'Datum C — Tertiary', color: 'bg-orange-500', text: 'Perpendicular to A and B. One contact point removes the last remaining movement.' },
];

export default function DatumSection() {
  const anim = useGdtAnimation(0.16);
  const [hl, setHl] = useState<Highlight>(null);
  return (
    <section id="datum-reference-system" className="scroll-mt-28 space-y-5 rounded-3xl border border-blue-100 bg-white p-5 sm:p-8 shadow-lg">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-widest text-blue-600">Datum reference system</div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Datums A, B and C</h2>
        <p className="mt-2 text-base sm:text-lg leading-relaxed text-slate-700">
          A <strong>datum</strong> is a theoretically exact reference point, axis, line, or plane used to establish the position and orientation of a
          component during manufacturing and inspection.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {DATUMS.map((d) => (
          <div
            key={d.id}
            onMouseEnter={() => setHl('datum')}
            onMouseLeave={() => setHl(null)}
            className="rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50 p-4"
          >
            <div className="flex items-center gap-2.5">
              <span className={`grid h-9 w-9 place-items-center rounded-lg text-lg font-extrabold text-white ${d.color}`}>{d.id}</span>
              <span className="text-base font-extrabold text-slate-900">{d.name}</span>
            </div>
            <p className="mt-2 text-[15px] leading-snug text-slate-600">{d.text}</p>
          </div>
        ))}
      </div>

      <GdtViewport camera={[5.6, 3.8, 6.4]} target={[1.4, 0.5, 1.0]}>
        <DatumScene p={anim.p} hl={hl} />
      </GdtViewport>

      <div className="flex flex-wrap gap-2.5">
        {anim.playing ? (
          <button type="button" onClick={anim.pause} className={`${btn} bg-blue-600 border-blue-600 text-white hover:bg-blue-700`}>
            <Pause size={16} /> Pause
          </button>
        ) : (
          <button type="button" onClick={anim.play} className={`${btn} bg-blue-600 border-blue-600 text-white hover:bg-blue-700`}>
            <Play size={16} /> Play
          </button>
        )}
        <button type="button" onClick={anim.replay} className={`${btn} bg-white border-blue-200 text-blue-700 hover:bg-blue-50`}>
          <RefreshCw size={16} /> Replay
        </button>
        <label className="ml-auto flex items-center gap-2 text-sm font-bold text-slate-700">
          Speed
          <input type="range" min={0.25} max={3} step={0.25} value={anim.speed} onChange={(e) => anim.setSpeed(parseFloat(e.target.value))} className="w-28 accent-blue-600" />
          <span className="w-10 font-mono text-blue-700">{anim.speed.toFixed(2)}×</span>
        </label>
      </div>
    </section>
  );
}
