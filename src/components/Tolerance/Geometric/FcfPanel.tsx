import { useState } from 'react';
import GdtSymbolSvg from '../../Gdt/GdtSymbolSvg';
import { DATUM_ROLES } from './gdtContent';
import type { Highlight } from './scenes/common';

export interface FcfSpec {
  symbolId: string;
  symbolName: string;
  definition: string;
  tol: string;
  diameter: boolean;
  datums: string[];
  note?: string;
}

interface Cell {
  id: string;
  hl: Highlight;
  title: string;
  text: string;
}

function buildCells(f: FcfSpec): Cell[] {
  const cells: Cell[] = [
    {
      id: 'symbol',
      hl: 'symbol',
      title: `Geometric characteristic — ${f.symbolName}`,
      text: `${f.definition} On the 3D model this is the feature that is highlighted.`,
    },
    {
      id: 'tol',
      hl: 'tolerance',
      title: `Tolerance value — ${f.diameter ? '⌀' : ''}${f.tol} mm`,
      text: f.diameter
        ? `The ⌀ symbol means the tolerance zone is a cylinder ${f.tol} mm in diameter. On the model this is the blue zone.`
        : `The total width of the tolerance zone is ${f.tol} mm. On the model this is the blue zone.`,
    },
  ];
  f.datums.forEach((d, i) => {
    const role = DATUM_ROLES[d] ?? { title: `Datum ${d}`, text: 'A theoretically exact reference.' };
    cells.push({ id: `datum-${i}`, hl: 'datum', title: role.title, text: `${role.text} It is shown as the light-blue reference on the 3D model.` });
  });
  return cells;
}

const cellBase = 'flex items-center justify-center border-r-2 border-slate-800 last:border-r-0 px-4 sm:px-5 py-3 text-xl sm:text-2xl font-extrabold text-slate-900 transition cursor-pointer select-none';

export default function FcfPanel({
  spec,
  onHighlight,
  featureLabel = 'Toleranced feature',
}: {
  spec: FcfSpec;
  onHighlight: (h: Highlight) => void;
  featureLabel?: string;
}) {
  const cells = buildCells(spec);
  const [active, setActive] = useState('symbol');
  const current = cells.find((c) => c.id === active) ?? cells[0];

  const choose = (c: Cell) => {
    setActive(c.id);
    onHighlight(c.hl);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="inline-flex overflow-hidden rounded-md border-2 border-slate-800 bg-white shadow-md">
          {cells.map((c) => {
            const on = c.id === active;
            return (
              <button
                key={c.id}
                type="button"
                onMouseEnter={() => choose(c)}
                onFocus={() => choose(c)}
                onClick={() => choose(c)}
                className={`${cellBase} ${on ? 'bg-blue-100 text-blue-800' : 'hover:bg-blue-50'}`}
                aria-label={c.title}
              >
                {c.id === 'symbol' ? (
                  <GdtSymbolSvg name={spec.symbolId} size={30} strokeWidth={2.4} />
                ) : c.id === 'tol' ? (
                  <span className="font-mono">
                    {spec.diameter ? '⌀' : ''}
                    {spec.tol}
                  </span>
                ) : (
                  <span className="font-mono">{spec.datums[Number(c.id.split('-')[1])]}</span>
                )}
              </button>
            );
          })}
        </div>
        {/* leader to the feature */}
        <div className="flex items-center gap-2 text-sm font-bold text-blue-700">
          <svg width="64" height="20" viewBox="0 0 64 20" aria-hidden>
            <line x1="0" y1="10" x2="56" y2="10" stroke="#2563eb" strokeWidth="2" />
            <polygon points="64,10 54,4 54,16" fill="#2563eb" />
          </svg>
          {featureLabel}
        </div>
      </div>

      <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
        <div className="text-base font-extrabold text-slate-900">{current.title}</div>
        <p className="mt-1 text-[15px] leading-relaxed text-slate-700">{current.text}</p>
      </div>
      <p className="text-[13px] text-slate-500">
        Hover or click a cell — the matching part of the 3D model is highlighted.
        {spec.note ? ` ${spec.note}` : ''}
      </p>
    </div>
  );
}
