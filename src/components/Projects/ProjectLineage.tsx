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
    <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
        <div>
          <span className="text-[10px] font-bold tracking-wider text-blue-600 uppercase">
            Industrial Engineering Pipeline
          </span>
          <h3 className="text-sm font-bold text-slate-900">Connected Project Lineage &amp; Lifecycle</h3>
        </div>
        <div className="text-[11px] font-mono text-slate-600 flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200">
          <span className="w-2 h-2 rounded-full bg-blue-600"></span>
          Book Lifecycle Integration
        </div>
      </div>

      {/* Pipeline Nodes */}
      <div className="overflow-x-auto pb-2">
        <div className="flex items-center min-w-[760px] justify-between relative py-2">
          {/* Connecting Line behind nodes */}
          <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-slate-200 -translate-y-1/2 z-0" />
          <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-blue-500 -translate-y-1/2 z-0 opacity-30" />

          {LINEAGE_STEPS.map((step) => {
            const isActive = step.id === currentTab;

            const content = (
              <div
                className={`relative z-10 flex flex-col items-center p-2.5 rounded-xl border transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 border-blue-500 shadow-sm ring-1 ring-blue-500'
                    : 'bg-white border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded mb-1 ${
                    isActive ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-700 border border-blue-100'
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
