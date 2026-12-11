import { Link } from 'react-router-dom';

interface ProjectLineageProps {
  currentTab: string;
}

const LINEAGE_STEPS = [
  { id: 'reverse-engineering', label: 'REVERSE ENG.', num: '01', desc: 'Physical Part → CAD Data' },
  { id: '3d-modeling', label: 'CAD MODELING', num: '05', desc: 'Virtual 3D Geometry' },
  { id: 'drafting-link', label: 'DRAFTING', num: '2D', desc: 'GD&T & Specifications', isExternal: true, link: '/workflow?tab=drafting' },
  { id: 'retrofitting', label: 'RETROFITTING', num: '02', desc: 'Machine Upgrade' },
  { id: 'analysis-link', label: 'ANALYSIS', num: 'FEA', desc: 'Structural Validation', isExternal: true, link: '/workflow?tab=analyse-project' },
  { id: 'patent-project', label: 'PATENT DEV.', num: '03', desc: 'IP & Prototype' },
  { id: 'npd', label: 'NPD LAUNCH', num: '04', desc: 'Idea → Commercial Product' },
];

export default function ProjectLineage({ currentTab }: ProjectLineageProps) {
  return (
    <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-[0_18px_40px_-30px_rgba(15,23,42,0.35)] space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
        <div>
          <span className="text-[10px] font-bold tracking-[0.14em] text-accent uppercase">
            Industrial Engineering Pipeline
          </span>
          <h3 className="text-sm font-bold text-slate-900">Connected Project Lineage &amp; Lifecycle</h3>
        </div>
        <div className="text-[11px] font-mono text-slate-600 flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200">
          <span className="w-2 h-2 rounded-full bg-accent animate-pulse"></span>
          Book Lifecycle Integration
        </div>
      </div>

      {/* Pipeline Nodes */}
      <div className="overflow-x-auto pb-2">
        <div className="flex items-center min-w-[760px] justify-between relative py-2">
          {/* Connecting Line behind nodes */}
          <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-slate-200 -translate-y-1/2 z-0" />
          <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-gradient-to-r from-accent via-cyan-400 to-accent -translate-y-1/2 z-0 opacity-40" />

          {LINEAGE_STEPS.map((step) => {
            const isActive = step.id === currentTab;

            const content = (
              <div
                className={`relative z-10 flex flex-col items-center px-3 py-2.5 rounded-xl border transition-all duration-300 cursor-pointer ${
                  isActive
                    ? 'bg-white border-accent ring-2 ring-accent shadow-[0_12px_26px_-12px_var(--color-accent)] -translate-y-0.5'
                    : 'bg-white border-slate-200 hover:border-accent/50 hover:-translate-y-0.5 hover:shadow-md'
                }`}
              >
                <span
                  className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded mb-1 ${
                    isActive ? 'bg-accent text-white' : 'bg-slate-50 text-slate-600 border border-slate-200'
                  }`}
                >
                  {step.num}
                </span>
                <span className="text-xs font-bold text-slate-900 text-center whitespace-nowrap">
                  {step.label}
                </span>
                <span className="text-[10px] text-slate-500 font-mono mt-0.5 whitespace-nowrap">
                  {step.desc}
                </span>
              </div>
            );

            if (step.isExternal && step.link) {
              return (
                <Link key={step.id} to={step.link}>
                  {content}
                </Link>
              );
            }

            return (
              <Link key={step.id} to={`/projects?tab=${step.id}`}>
                {content}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
