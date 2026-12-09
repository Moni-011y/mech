import { calcTolerance, fmt, type ToleranceValues } from './bilateralMath';

export default function DimensionTable({ values, equal }: { values: ToleranceValues; equal: boolean }) {
  const { maxLimit, minLimit, total } = calcTolerance(values);
  const up = values.upper === 0 ? '0' : `+${fmt(values.upper)}`;
  const lo = values.lower === 0 ? '0' : `−${fmt(values.lower)}`;
  const notation =
    equal && values.upper > 0
      ? `${fmt(values.nominal)} ± ${fmt(values.upper)} mm`
      : `${fmt(values.nominal)} ${up} / ${lo} mm`;

  const rows: { label: string; value: string; tone?: string }[] = [
    { label: 'Nominal Dimension', value: `${fmt(values.nominal)} mm`, tone: 'text-blue-700' },
    { label: 'Upper Deviation', value: `${up} mm`, tone: 'text-emerald-700' },
    { label: 'Lower Deviation', value: `${lo} mm`, tone: 'text-rose-600' },
    { label: 'Maximum Limit', value: `${fmt(maxLimit)} mm`, tone: 'text-slate-900' },
    { label: 'Minimum Limit', value: `${fmt(minLimit)} mm`, tone: 'text-slate-900' },
    { label: 'Total Tolerance', value: `${fmt(total)} mm`, tone: 'text-amber-700' },
  ];

  return (
    <div className="bg-white border border-blue-100 rounded-2xl shadow-md overflow-hidden">
      <div className="px-5 py-3.5 bg-gradient-to-r from-blue-700 to-blue-600 flex items-center justify-between gap-2">
        <span className="text-white text-sm font-bold">Dimension Table</span>
        <span className="text-[11px] font-mono font-bold text-blue-100">{notation}</span>
      </div>
      <table className="w-full text-sm">
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.label} className={i % 2 ? 'bg-slate-50/70' : 'bg-white'}>
              <th className="text-left font-semibold text-slate-600 px-5 py-3">{r.label}</th>
              <td className={`text-right font-mono font-extrabold px-5 py-3 ${r.tone ?? ''}`}>{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
