import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface SearchItem {
  id: string;
  title: string;
  category: string;
  desc: string;
  link: string;
}

const SEARCH_DATABASE: SearchItem[] = [
  { id: '1', title: 'Involute Gear Kinematics', category: 'Gear Lab', desc: 'Module, pitch diameter, addendum, dedendum, and gear ratio calculations.', link: '/gear-lab' },
  { id: '2', title: 'Spur Gear vs Helical Gear', category: 'Gear Lab', desc: 'Comparison of parallel vs angled tooth gear geometries and meshing.', link: '/gear-lab' },
  { id: '3', title: 'Feature Control Frame (FCF)', category: 'GD&T', desc: 'Geometric characteristic symbols, tolerance values, modifiers, and datums.', link: '/gdt-lab' },
  { id: '4', title: 'ASME Y14.5 Dimensioning', category: 'Standards', desc: 'Standard rules for geometric dimensioning and tolerancing.', link: '/standards' },
  { id: '5', title: 'ISO 286 Hole/Shaft Fits', category: 'Standards', desc: 'Calculates clearance, transition, and interference fit limits in microns.', link: '/standards' },
  { id: '6', title: 'Engineering Workflow Pipeline', category: 'Workflow', desc: '11-stage industrial product development process from requirement to production.', link: '/workflow' },
  { id: '7', title: 'Gearbox Reverse Engineering', category: 'Projects', desc: 'Step-by-step physical gear measurement, module estimation, and CAD reconstruction.', link: '/projects' },
  { id: '8', title: 'Wheelchair Frame FEA Analysis', category: 'Projects', desc: 'Static structural FEA simulation, equivalent stress, deformation, and factor of safety.', link: '/projects' },
  { id: '9', title: 'Bill of Materials (BOM)', category: 'Topics', desc: 'EBOM, MBOM, Service BOM, single-level, and multi-level assembly BOM trees.', link: '/bom-calculator' },
  { id: '10', title: 'Drawing Title Block Studio', category: 'Topics', desc: 'ISO/ASME compliant drawing sheet title blocks, projection angles, and revisions.', link: '/topics' },
  { id: '11', title: 'Fundamentals of Sheet Metal', category: 'Topics', desc: 'Thickness, bending deformation, neutral axis, bend radius and angle, flat pattern and K-factor.', link: '/topics/sheet-metal/fundamentals' },
  { id: '12', title: 'Sheet Metal Design', category: 'Topics', desc: 'Sheet metal hub: learning modules and the handbook roadmap.', link: '/topics/sheet-metal' },
  { id: '13', title: 'Product Lifecycle Management (PLM)', category: 'Topics', desc: 'Product lifecycle stages, PDM, CAD/CAM/CAE, BOM, ECR/ECO, revision control and digital thread.', link: '/topics/plm' },
  { id: '14', title: 'Product Data Management (PDM)', category: 'Topics', desc: 'Data vault, check-in and check-out, version and revision control, metadata, BOM, where-used, workflow and ECR/ECO.', link: '/topics/pdm' },
];

export default function SearchModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else {
          // Trigger search modal open
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const results = query.trim() === ''
    ? SEARCH_DATABASE
    : SEARCH_DATABASE.filter(
        (item) =>
          item.title.toLowerCase().includes(query.toLowerCase()) ||
          item.desc.toLowerCase().includes(query.toLowerCase()) ||
          item.category.toLowerCase().includes(query.toLowerCase())
      );

  const handleSelect = (link: string) => {
    navigate(link);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-900/40 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh] animate-fadeIn">
        {/* Search Input Bar */}
        <div className="p-4 border-b border-slate-200 flex items-center gap-3 bg-slate-50">
          <svg className="w-5 h-5 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            autoFocus
            placeholder="Type to search topics, formulas, CAD models, GD&T, standards..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-slate-900 text-sm font-medium outline-none placeholder:text-slate-400"
          />
          <button
            onClick={onClose}
            className="px-2 py-1 text-xs font-mono text-slate-500 hover:text-slate-900 bg-white rounded-md border border-slate-200 shadow-xs"
          >
            ESC
          </button>
        </div>

        {/* Results List */}
        <div className="p-3 overflow-y-auto divide-y divide-slate-100 flex-1">
          {results.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              No matching topics or CAD resources found.
            </div>
          ) : (
            results.map((item) => (
              <div
                key={item.id}
                onClick={() => handleSelect(item.link)}
                className="p-3 hover:bg-slate-50 rounded-xl cursor-pointer transition group flex items-start justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-100">
                      {item.category}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition">
                      {item.title}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
                </div>
                <span className="text-xs font-semibold text-blue-600 opacity-0 group-hover:opacity-100 transition shrink-0">
                  Open →
                </span>
              </div>
            ))
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 flex justify-between items-center font-medium">
          <span>Search MECH INDUSTRIAL Engineering Knowledge Base</span>
          <span className="font-mono">{results.length} Topics Available</span>
        </div>
      </div>
    </div>
  );
}
