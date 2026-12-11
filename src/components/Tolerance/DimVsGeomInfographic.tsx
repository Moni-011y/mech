import type { ReactNode } from 'react';

const FONT = { fontFamily: 'Inter, system-ui, sans-serif' } as const;

function Check({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-blue-600 text-[11px] font-bold leading-none text-white">✓</span>
      <span>{children}</span>
    </li>
  );
}

function Fcf({ small }: { small?: boolean }) {
  const cell = `grid place-items-center border border-slate-800 bg-white font-bold text-slate-900 ${small ? 'h-6 px-2 text-xs' : 'h-11 px-3.5 text-xl'}`;
  return (
    <div className="inline-flex" style={FONT}>
      <div className={cell}>⌖</div>
      <div className={`${cell} border-l-0`}>⌀0.10</div>
      <div className={`${cell} border-l-0`}>A</div>
    </div>
  );
}

function Cylinder() {
  return (
    <svg viewBox="0 0 380 190" className="w-full h-auto" role="img" aria-label="Steel shaft with diameter 50 ± 0.05 mm">
      <defs>
        <linearGradient id="cylBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f7fb" />
          <stop offset="0.25" stopColor="#c9d2de" />
          <stop offset="0.55" stopColor="#8a95a6" />
          <stop offset="0.8" stopColor="#b7c0cc" />
          <stop offset="1" stopColor="#6f7a8b" />
        </linearGradient>
        <radialGradient id="cylEnd" cx="0.45" cy="0.4" r="0.7">
          <stop offset="0" stopColor="#eef2f7" />
          <stop offset="1" stopColor="#8f9aab" />
        </radialGradient>
        <radialGradient id="cylHole" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#2b3442" />
          <stop offset="1" stopColor="#6b7686" />
        </radialGradient>
      </defs>
      <ellipse cx="190" cy="176" rx="150" ry="9" fill="#0f2a55" opacity="0.12" />
      <path d="M60 36 L292 22 A24 66 0 0 1 292 154 L60 140 A24 52 0 0 1 60 36Z" fill="url(#cylBody)" />
      <ellipse cx="62" cy="88" rx="26" ry="52" fill="url(#cylEnd)" stroke="#7c8798" strokeWidth="1.5" />
      <ellipse cx="55" cy="88" rx="11" ry="21" fill="url(#cylHole)" />
      <path d="M62 38 L292 24" stroke="#fff" strokeOpacity="0.6" strokeWidth="2" fill="none" />
      <g stroke="#1d4ed8" strokeWidth="1.8" fill="none">
        <line x1="338" y1="22" x2="338" y2="154" />
        <line x1="298" y1="22" x2="346" y2="22" />
        <line x1="298" y1="154" x2="346" y2="154" />
        <path d="M338 22 l-4 10 h8z M338 154 l-4 -10 h8z" fill="#1d4ed8" />
      </g>
    </svg>
  );
}

function Plate() {
  return (
    <svg viewBox="0 0 440 250" className="w-full h-auto" role="img" aria-label="Plate with a hole positioned relative to datum A">
      <defs>
        <linearGradient id="plTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e5eaf1" />
          <stop offset="0.5" stopColor="#b3bdcb" />
          <stop offset="1" stopColor="#d3dae4" />
        </linearGradient>
        <linearGradient id="plFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9aa5b6" />
          <stop offset="1" stopColor="#6c7787" />
        </linearGradient>
        <linearGradient id="plSide" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7f8a9b" />
          <stop offset="1" stopColor="#5d6879" />
        </linearGradient>
        <radialGradient id="plHole" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#38414f" />
          <stop offset="1" stopColor="#8893a3" />
        </radialGradient>
      </defs>
      {/* datum plane */}
      <polygon points="10,150 190,215 425,150 290,98" fill="#4da3ff" opacity="0.3" stroke="#3b82f6" strokeOpacity="0.5" />
      {/* plate */}
      <polygon points="30,128 165,60 385,98 255,168" fill="url(#plTop)" stroke="#8d98a9" />
      <polygon points="30,128 255,168 255,196 30,154" fill="url(#plFront)" />
      <polygon points="255,168 385,98 385,126 255,196" fill="url(#plSide)" />
      {/* hole */}
      <ellipse cx="205" cy="108" rx="52" ry="22" fill="#cdd5e0" stroke="#3b82f6" strokeWidth="3.5" />
      <ellipse cx="205" cy="111" rx="42" ry="16" fill="url(#plHole)" />
      <ellipse cx="205" cy="108" rx="58" ry="26" fill="none" stroke="#60a5fa" strokeOpacity="0.6" strokeWidth="5" />
      {/* leader line */}
      <line x1="205" y1="12" x2="205" y2="96" stroke="#1d4ed8" strokeWidth="1.8" />
      <path d="M205 100 l-5 -12 h10z" fill="#1d4ed8" />
      {/* datum A flag */}
      <line x1="370" y1="190" x2="330" y2="150" stroke="#1d4ed8" strokeWidth="1.8" />
      <path d="M326 146 l12 3 l-9 8z" fill="#1d4ed8" />
    </svg>
  );
}

function ZoneIcon({ geo }: { geo?: boolean }) {
  return (
    <svg viewBox="0 0 200 40" className="h-9 w-[170px]" aria-hidden>
      <defs>
        <linearGradient id={geo ? 'zg' : 'zd'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dbeafe" />
          <stop offset="1" stopColor="#60a5fa" />
        </linearGradient>
      </defs>
      {geo ? (
        <g>
          <rect x="30" y="4" width="120" height="32" rx="10" fill="none" stroke="#60a5fa" strokeDasharray="4 3" />
          <rect x="45" y="9" width="90" height="22" rx="8" fill="url(#zg)" opacity="0.8" stroke="#3b82f6" />
          <ellipse cx="135" cy="20" rx="7" ry="11" fill="#bfdbfe" stroke="#3b82f6" />
          <ellipse cx="150" cy="20" rx="7" ry="16" fill="none" stroke="#60a5fa" strokeDasharray="3 3" />
        </g>
      ) : (
        <g stroke="#0f2a55" strokeWidth="1.6" fill="#0f2a55">
          <line x1="8" y1="8" x2="8" y2="32" />
          <line x1="8" y1="20" x2="40" y2="20" />
          <path d="M8 20 l9 -4 v8z" stroke="none" />
          <rect x="52" y="8" width="70" height="24" rx="10" fill="url(#zd)" stroke="#3b82f6" />
          <line x1="132" y1="20" x2="170" y2="20" />
          <path d="M172 20 l-9 -4 v8z" stroke="none" />
          <line x1="172" y1="8" x2="172" y2="32" />
        </g>
      )}
    </svg>
  );
}

const ROWS: { icon: string; label: string; dim: ReactNode; geo: ReactNode }[] = [
  { icon: '⚙️', label: 'What it Controls?', dim: 'Size (e.g., diameter, length)', geo: 'Shape, orientation, location, runout' },
  { icon: '🏷️', label: 'Example', dim: '50.00 ± 0.05 mm', geo: <Fcf small /> },
  {
    icon: '🧊',
    label: 'Tolerance Zone',
    dim: (
      <span className="flex flex-wrap items-center gap-3">
        <ZoneIcon />
        <span>49.95 – 50.05 mm</span>
      </span>
    ),
    geo: (
      <span className="flex flex-wrap items-center gap-3">
        <ZoneIcon geo />
        <span>⌀ 0.10 mm zone</span>
      </span>
    ),
  },
  { icon: '🎯', label: 'Requires Datum?', dim: 'No — the size is measured on the feature itself', geo: 'Often yes — datums A, B, C define the reference frame (form controls need none)' },
  { icon: '💡', label: 'Purpose', dim: 'Keep the size within limits', geo: 'Ensure proper function and assembly' },
  { icon: '🔣', label: 'How it is written', dim: 'Plus/minus values, limit dimensions or fit codes (e.g. 50 h7, 49.95 / 50.05)', geo: 'Standard GD&T symbol inside a feature control frame: symbol | tolerance | datums' },
  { icon: '📐', label: 'Shape of the zone', dim: 'Two limits of size — a minimum and a maximum value', geo: 'A 3D zone: two parallel planes, a cylinder, a circle or a boundary around the ideal feature' },
  { icon: '🔧', label: 'Features it is applied to', dim: 'Length, diameter, width, thickness, depth', geo: 'Flatness, straightness, circularity, parallelism, perpendicularity, position, runout…' },
  { icon: '🚫', label: 'What it cannot catch', dim: 'A bent, tilted, out-of-round or off-position part can still be “in size”', geo: 'Does not limit size on its own — a size tolerance is still needed alongside it' },
  { icon: '🧩', label: 'Effect on assembly', dim: 'Decides whether a shaft can enter a hole (clearance, transition or interference fit)', geo: 'Decides whether mating features line up, seat flat and rotate without wobble' },
  { icon: '🔍', label: 'Inspection tools', dim: 'Vernier caliper, micrometer, bore gauge, go/no-go gauge', geo: 'CMM, height gauge, surface plate, dial indicator, functional gauge' },
  { icon: '⚠️', label: 'Typical defect', dim: 'Oversize or undersize feature', geo: 'Warped, tapered, wobbling or mislocated feature even though the size is correct' },
  { icon: '📘', label: 'Governing standards', dim: 'ISO 286 limits and fits, ASME Y14.5 (size rules)', geo: 'ASME Y14.5, ISO 1101, ISO 5459 (datums)' },
  { icon: '💰', label: 'Cost & effort', dim: 'Simple and cheap to specify and inspect', geo: 'Needs training and better metrology, but can allow more usable parts by giving bonus tolerance' },
];

export function DimVsGeomInfographic() {
  return (
    <section
      className="relative overflow-hidden rounded-[28px] border border-sky-200 bg-gradient-to-b from-[#eaf3ff] to-[#f6faff] p-4 sm:p-6 shadow-[0_0_60px_rgba(59,130,246,0.22)]"
      style={FONT}
    >
      {/* blueprint grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(#cfe0f5 1px, transparent 1px), linear-gradient(90deg, #cfe0f5 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative space-y-5">
        {/* Title */}
        <div className="text-center">
          <div className="inline-block rounded-full bg-gradient-to-b from-[#12448f] to-[#0a2a63] px-6 sm:px-12 py-2.5 shadow-[0_0_30px_rgba(37,99,235,0.55)]">
            <h3 className="text-xl sm:text-[34px] font-extrabold leading-tight tracking-tight text-white">
              Geometrical Tolerance <span className="text-amber-300">vs</span> Dimensional Tolerance
            </h3>
          </div>
          <p className="mt-2 text-base sm:text-xl font-bold italic text-[#0a2a63]">Size tells how big, GD&amp;T tells how perfect!</p>
        </div>

        {/* Two panels */}
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Dimensional */}
          <div className="overflow-hidden rounded-3xl lx-glow lx-glow-sky lx-shine lx-lift">
            <div className="flex items-center gap-4 bg-gradient-to-r from-[#0a2a63] to-[#17509e] px-4 py-3 text-white">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-sky-200 bg-white text-3xl shadow">📏</div>
              <div className="flex-1 text-center pr-10">
                <div className="text-xl sm:text-[28px] font-extrabold leading-tight">Dimensional Tolerance</div>
                <div className="text-sm sm:text-lg italic text-sky-100">Controls the Size of a Feature</div>
              </div>
            </div>
            <div className="p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-[62%]">
                  <Cylinder />
                </div>
                <div className="rounded-xl border border-sky-300 bg-sky-100/80 shadow-[0_0_14px_rgba(59,130,246,0.3)] px-3 py-2 text-sm sm:text-lg font-bold text-slate-900">
                  Ø 50.00 ± 0.05 mm
                </div>
              </div>
              <div className="mx-auto w-fit rounded-xl border border-sky-300 bg-sky-100 shadow-[0_0_16px_rgba(59,130,246,0.35)] px-8 py-2 text-center text-slate-900">
                <div className="text-sm sm:text-base font-bold">Acceptable Range:</div>
                <div className="text-lg sm:text-2xl font-extrabold">49.95 mm to 50.05 mm</div>
              </div>
              <ul className="space-y-1.5 rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-sm sm:text-base font-medium text-slate-800">
                <Check>Controls size (diameter, length, thickness)</Check>
                <Check>Allows variation within limits</Check>
                <Check>Simple and straightforward</Check>
              </ul>
            </div>
          </div>

          {/* Geometrical */}
          <div className="overflow-hidden rounded-3xl lx-glow lx-glow-sky lx-shine lx-lift">
            <div className="flex items-center gap-4 bg-gradient-to-r from-[#0a2a63] to-[#17509e] px-4 py-3 text-white">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-sky-200 bg-white text-3xl text-blue-700 shadow">⌖</div>
              <div className="flex-1 text-center pr-10">
                <div className="text-xl sm:text-[28px] font-extrabold leading-tight">Geometrical Tolerance (GD&amp;T)</div>
                <div className="text-sm sm:text-lg italic text-sky-100">Controls the Shape, Orientation &amp; Location</div>
              </div>
            </div>
            <div className="p-4 sm:p-5 space-y-4">
              <div className="relative">
                <div className="flex justify-center pt-1">
                  <Fcf />
                </div>
                <div className="grid items-center gap-2 sm:grid-cols-[1fr_150px]">
                  <Plate />
                  <div className="rounded-xl border border-sky-300 bg-sky-100/80 shadow-[0_0_14px_rgba(59,130,246,0.3)] px-3 py-2 text-sm sm:text-base font-semibold leading-snug text-slate-900">
                    Hole Position must be within <strong className="text-base sm:text-lg">Ø 0.10 mm</strong> with respect to Datum A
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-sm sm:text-base font-medium text-slate-800">
                <div className="mb-1 font-bold">Controls:</div>
                <ul className="space-y-1.5">
                  <Check>Form (straightness, flatness, roundness)</Check>
                  <Check>Orientation (parallelism, perpendicularity)</Check>
                  <Check>Location (position, concentricity, symmetry)</Check>
                  <Check>Runout (circular, total runout)</Check>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Comparison table */}
        <div className="overflow-hidden rounded-2xl lx-glow lx-glow-white lx-shine">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm sm:text-base">
              <thead>
                <tr className="bg-gradient-to-b from-[#12448f] to-[#0a2a63] text-white">
                  <th className="w-[26%] px-4 py-2.5 text-center text-lg font-bold">Aspect</th>
                  <th className="w-[37%] border-l border-white/30 px-4 py-2.5 text-center text-lg font-bold">Dimensional Tolerance</th>
                  <th className="w-[37%] border-l border-white/30 px-4 py-2.5 text-center text-lg font-bold">Geometrical Tolerance (GD&amp;T)</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r, i) => (
                  <tr key={r.label} className={`${i % 2 ? 'bg-sky-50' : 'bg-white'} border-t border-sky-200 transition-colors hover:bg-sky-100 hover:shadow-[inset_0_0_18px_rgba(59,130,246,0.25)]`}>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                      <span className="flex items-center gap-3">
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-sky-100 text-lg">{r.icon}</span>
                        {r.label}
                      </span>
                    </td>
                    <td className="border-l border-sky-200 px-4 py-2.5 text-slate-800">{r.dim}</td>
                    <td className="border-l border-sky-200 px-4 py-2.5 text-slate-800">{r.geo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Key takeaway */}
        <div className="flex items-center gap-4 rounded-2xl border border-emerald-400 bg-gradient-to-r from-emerald-50 to-lime-50 px-4 py-3 lx-shine shadow-[0_0_0_1px_rgba(110,231,183,0.5),0_0_24px_rgba(16,185,129,0.35),0_0_60px_rgba(16,185,129,0.15)] transition-shadow duration-300 hover:shadow-[0_0_0_1px_rgba(110,231,183,0.8),0_0_34px_rgba(16,185,129,0.55),0_0_90px_rgba(16,185,129,0.25)]">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-emerald-500 text-2xl font-bold text-white shadow">✓</span>
          <p className="text-sm sm:text-lg text-slate-800">
            <strong className="text-xl font-extrabold text-[#0a2a63]">Key Takeaway: </strong>
            Dimensional tolerance controls how big a feature is, while <strong>Geometrical Tolerance (GD&amp;T)</strong> ensures that the feature is also in the right shape, position and orientation for perfect fit and function.
          </p>
          <span className="hidden text-5xl text-blue-600 sm:block" aria-hidden>⚙</span>
        </div>
      </div>
    </section>
  );
}
