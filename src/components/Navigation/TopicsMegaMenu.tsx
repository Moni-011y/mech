import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

export interface TopicMenuItem {
  id: string;
  title: string;
  link: string;
  icon?: string;
  badge?: string;
  desc?: string;
  children?: TopicMenuItem[];
}

export const TOPICS_MENU_TREE: TopicMenuItem[] = [
  {
    id: 'engineering-drafting',
    title: 'ENGINEERING DRAFTING',
    link: '/topics/engineering-drafting',
    icon: '📐',
    desc: 'Orthographic, Isometric, Sectional, Detail & Assembly Drawings',
  },
  {
    id: 'bom',
    title: 'BILL OF MATERIALS',
    link: '/topics/bom',
    icon: '📋',
    desc: 'BOM Hierarchy, EBOM, MBOM & Service Documentation',
    children: [
      {
        id: 'bom-types',
        title: 'TYPES',
        link: '/topics/bom/types',
        desc: 'EBOM, MBOM, Single-Level & Multi-Level BOMs',
      },
      {
        id: 'bom-standards',
        title: 'STANDARDS',
        link: '/topics/bom/standards',
        desc: 'ISO 7573 & ASME Y14.34 BOM Formatting Rules',
      },
    ],
  },
  {
    id: 'title-block',
    title: 'TITLE BLOCK',
    link: '/topics/title-block',
    icon: '📄',
    desc: 'ISO 7200 / ASME Y14.1 Technical Drawing Title Block Studio',
  },
  {
    id: 'engineering-analysis',
    title: 'ENGINEERING ANALYSIS',
    link: '/topics/engineering-analysis',
    icon: '📈',
    desc: 'FEA Stress Heatmaps, Factor of Safety & Kinematics',
  },
  {
    id: 'gears',
    title: 'GEARS',
    link: '/topics/gears',
    icon: '⚙️',
    desc: 'Comprehensive Gear Engineering, Tooth Mechanics & Calculations',
    children: [
      {
        id: 'gears-terminology',
        title: 'TERMINOLOGY',
        link: '/topics/gears/terminology',
        desc: 'Module, Pitch Dia, Addendum, Dedendum, Pressure Angle',
      },
      {
        id: 'gears-types',
        title: 'TYPES',
        link: '/topics/gears/types',
        desc: '6 Industrial Gear Geometry Types',
        children: [
          { id: 'spur-gear', title: 'SPUR GEAR', link: '/topics/gears/types/spur', desc: 'Parallel shaft power transmission' },
          { id: 'helical-gear', title: 'HELICAL GEAR', link: '/topics/gears/types/helical', desc: 'High-speed, low-noise angled teeth' },
          { id: 'bevel-gear', title: 'BEVEL GEAR', link: '/topics/gears/types/bevel', desc: 'Intersecting 90° shaft transmission' },
          { id: 'worm-gear', title: 'WORM GEAR', link: '/topics/gears/types/worm', desc: 'High gear ratio self-locking drive' },
          { id: 'rack-and-pinion', title: 'RACK AND PINION', link: '/topics/gears/types/rack-and-pinion', desc: 'Rotary to linear motion transformation' },
          { id: 'internal-gear', title: 'INTERNAL GEAR', link: '/topics/gears/types/internal', desc: 'Planetary gear set ring configuration' },
        ],
      },
      {
        id: 'gears-selection',
        title: 'GEAR SELECTION',
        link: '/topics/gears/selection',
        desc: 'Application-based gear type & material selection',
      },
      {
        id: 'gears-ratio',
        title: 'GEAR RATIO',
        link: '/topics/gears/ratio',
        desc: 'Speed reduction & torque multiplication formulas',
      },
      {
        id: 'gears-speed-calculation',
        title: 'SPEED CALCULATION',
        link: '/topics/gears/speed-calculation',
        desc: 'RPM, Pitch Line Velocity (v), Transmission Output',
      },
      {
        id: 'gears-module',
        title: 'MODULE',
        link: '/topics/gears/module',
        desc: 'Module (m = d/Z) sizing & ISO pitch standards',
      },
      {
        id: 'gears-manual-calculation',
        title: 'MANUAL CALCULATION',
        link: '/topics/gears/calculation',
        desc: 'Step-by-step gear design calculations',
        children: [
          { id: 'pair-and-other-gears', title: 'PAIR AND OTHER GEARS', link: '/topics/gears/calculation/pair-and-other-gears', desc: 'Mating gear center distance & backlash' },
          { id: 'gear-calculations', title: 'GEAR CALCULATIONS', link: '/topics/gears/calculation/calculations', desc: 'Lewis Bending Stress & Contact Fatigue' },
        ],
      },
      {
        id: 'gears-how-to-draw',
        title: 'HOW TO DRAW',
        link: '/topics/gears/how-to-draw',
        desc: '2D Involute tooth profile drafting procedure',
      },
      {
        id: 'gears-reverse-engineering',
        title: 'REVERSE ENGINEERING',
        link: '/topics/gears/reverse-engineering',
        desc: 'Gear measurement & CAD replacement workflow',
        children: [
          { id: 're-workflow', title: 'WORKFLOW', link: '/topics/gears/reverse-engineering/workflow', desc: 'Physical gear sampling to CNC production' },
          { id: 're-procedure', title: 'PROCEDURE', link: '/topics/gears/reverse-engineering/procedure', desc: 'Span measurement & pin over wire micrometer' },
          { id: 're-drawing-req', title: 'DRAWING REQUIREMENTS', link: '/topics/gears/reverse-engineering/drawing-requirements', desc: 'Gear data table & GD&T runout callouts' },
        ],
      },
    ],
  },
  {
    id: 'sheet-metal',
    title: 'SHEET METAL',
    link: '/topics/sheet-metal',
    icon: '✂️',
    badge: 'NEW',
    desc: 'Fundamentals: thickness, bending, neutral axis, K-factor & flat pattern',
  },
  {
    id: 'plm',
    title: 'PRODUCT LIFECYCLE MANAGEMENT',
    link: '/topics/plm',
    icon: '♻️',
    badge: 'NEW',
    desc: 'Concept → design → manufacturing → service → end-of-life',
  },
  {
    id: 'pdm',
    title: 'PRODUCT DATA MANAGEMENT',
    link: '/topics/pdm',
    icon: '🗄️',
    badge: 'NEW',
    desc: 'Vault, check-in/out, revisions, BOM, ECR/ECO and release',
  },
];

interface TopicsMegaMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onToggle: () => void;
}

export default function TopicsMegaMenu({ isOpen, onClose, onToggle }: TopicsMegaMenuProps) {
  const navigate = useNavigate();
  const location = useLocation();

  // Desktop active submenu state - both start null so ONLY main dropdown opens first!
  const [activeLevel1, setActiveLevel1] = useState<string | null>(null);
  const [activeLevel2, setActiveLevel2] = useState<string | null>(null);

  // Mobile accordion state - starts null so only main options show first
  const [mobileExpanded1, setMobileExpanded1] = useState<string | null>(null);
  const [mobileExpanded2, setMobileExpanded2] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuLeftOffset, setMenuLeftOffset] = useState<number>(0);

  // Auto-clamp dropdown position so it never overflows off-screen
  useEffect(() => {
    if (!isOpen) {
      setMenuLeftOffset(0);
      return;
    }

    const updatePosition = () => {
      if (!containerRef.current || !menuRef.current) return;
      const buttonRect = containerRef.current.getBoundingClientRect();
      const menuWidth = menuRef.current.offsetWidth;
      const viewportWidth = window.innerWidth;
      const padding = 16;

      const naturalRight = buttonRect.left + menuWidth;

      if (naturalRight > viewportWidth - padding) {
        const overflow = naturalRight - (viewportWidth - padding);
        const maxShift = buttonRect.left - padding;
        const actualShift = Math.min(overflow, Math.max(0, maxShift));
        setMenuLeftOffset(-actualShift);
      } else {
        setMenuLeftOffset(0);
      }
    };

    updatePosition();
    const timer = setTimeout(updatePosition, 30);
    window.addEventListener('resize', updatePosition);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen, activeLevel1, activeLevel2]);

  // Reset opened sub-dropdowns whenever the menu closes
  useEffect(() => {
    if (!isOpen) {
      setActiveLevel1(null);
      setActiveLevel2(null);
      setMobileExpanded1(null);
      setMobileExpanded2(null);
    }
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Handle clicking an option in the Main Dropdown (Level 1)
  const handleL1Click = (item: TopicMenuItem) => {
    const hasChildren = item.children && item.children.length > 0;
    if (hasChildren) {
      // Toggle or open the sub-dropdown box for this option
      if (activeLevel1 === item.id) {
        setActiveLevel1(null);
        setActiveLevel2(null);
      } else {
        setActiveLevel1(item.id);
        setActiveLevel2(null);
      }
    } else {
      // Direct topic link - navigate & close
      navigate(item.link);
      onClose();
    }
  };

  // Handle clicking an option in the Sub Dropdown (Level 2)
  const handleL2Click = (sub: TopicMenuItem) => {
    const hasChildren = sub.children && sub.children.length > 0;
    if (hasChildren) {
      // Toggle or open the sub-sub-dropdown box for this sub-option
      if (activeLevel2 === sub.id) {
        setActiveLevel2(null);
      } else {
        setActiveLevel2(sub.id);
      }
    } else {
      // Direct subtopic link - navigate & close
      navigate(sub.link);
      onClose();
    }
  };

  // Find currently selected level items
  const currentL1 = TOPICS_MENU_TREE.find((item) => item.id === activeLevel1);
  const currentL2 = currentL1?.children?.find((item) => item.id === activeLevel2);

  return (
    <div className="relative" ref={containerRef}>
      {/* Top Bar Trigger Button */}
      <button
        onClick={onToggle}
        aria-haspopup="true"
        aria-expanded={isOpen}
        role="menuitem"
        className={`px-3 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
          isOpen || location.pathname.startsWith('/topics')
            ? 'text-blue-600 bg-blue-50'
            : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
        }`}
      >
        Topics
        <span className={`text-[10px] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
          ▾
        </span>
      </button>

      {/* DESKTOP CASCADING DROPDOWNS (Hidden on Mobile) */}
      {isOpen && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Topics Menu"
          onMouseLeave={onClose}
          style={{
            transform: `translateX(${menuLeftOffset}px)`,
            transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="hidden lg:flex w-max items-start absolute left-0 top-full mt-2 z-50"
        >
          {/* ═══════════════════════════════════════════════════
              BOX 1: MAIN DROPDOWN BOX (OPENS FIRST)
              ═══════════════════════════════════════════════════ */}
          <div className="tm-box tm-pop w-80 xl:w-[22rem] shrink-0">
            {/* Header */}
            <div className="tm-head">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-600" />
                Topics Menu
              </span>
              <span className="tm-hint">
                Click to expand <span aria-hidden="true">›</span>
              </span>
            </div>

            {/* Main Options */}
            <div className="space-y-1 max-h-[75vh] overflow-y-auto pr-0.5">
              {TOPICS_MENU_TREE.map((item) => {
                const isSelected = activeLevel1 === item.id;
                const hasChildren = item.children && item.children.length > 0;

                return (
                  <div
                    key={item.id}
                    onClick={() => handleL1Click(item)}
                    role="menuitem"
                    aria-haspopup={hasChildren ? 'true' : 'false'}
                    aria-expanded={isSelected}
                    className={`tm-row group ${isSelected ? 'is-open' : ''} ${
                      location.pathname === item.link || location.pathname.startsWith(item.link + '/') ? 'is-current' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-1">
                      <span className="tm-icon">
                        {item.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`tm-title ${isSelected ? 'text-blue-700' : 'group-hover:text-blue-600'}`}>
                            {item.title}
                          </span>
                          {item.badge && (
                            <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p className="tm-desc">{item.desc}</p>
                      </div>
                    </div>

                    {/* Expand indicator for items with sub-options */}
                    {hasChildren && (
                      <div className={`tm-sub ${isSelected ? 'is-on' : ''}`}>
                        <span>{item.children!.length} SUB</span>
                        <span className={`tm-chev ${isSelected ? 'is-on' : ''}`}>›</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ═══════════════════════════════════════════════════
              BOX 2: SUB DROPDOWN BOX (OPENS AFTER CLICKING OPTION)
              ═══════════════════════════════════════════════════ */}
          {currentL1?.children && currentL1.children.length > 0 && (
            <div className="tm-box tm-pop ml-2 w-80 xl:w-[22rem] shrink-0">
              {/* Header */}
              <div className="tm-head">
                <div className="flex items-center gap-1.5 text-blue-700 truncate">
                  <span>{currentL1.icon}</span>
                  <span className="truncate">{currentL1.title}</span>
                </div>
                <Link
                  to={currentL1.link}
                  onClick={onClose}
                  className="tm-viewall"
                >
                  view all →
                </Link>
              </div>

              {/* Sub-Options List */}
              <div className="space-y-1 max-h-[75vh] overflow-y-auto pr-0.5">
                {currentL1.children.map((sub) => {
                  const isSelected = activeLevel2 === sub.id;
                  const hasChildren = sub.children && sub.children.length > 0;

                  return (
                    <div
                      key={sub.id}
                      onClick={() => handleL2Click(sub)}
                      role="menuitem"
                      aria-haspopup={hasChildren ? 'true' : 'false'}
                      aria-expanded={isSelected}
                      className={`tm-row group ${isSelected ? 'is-open' : ''} ${location.pathname === sub.link ? 'is-current' : ''}`}
                    >
                      <div className="min-w-0 pr-1">
                        <div className={`tm-title ${isSelected ? 'text-blue-700' : 'text-slate-900 group-hover:text-blue-600'}`}>
                          {sub.title}
                        </div>
                        {sub.desc && (
                          <p className="tm-desc">{sub.desc}</p>
                        )}
                      </div>

                      {hasChildren ? (
                        <div className={`tm-sub ${isSelected ? 'is-on' : ''}`}>
                          <span>TYPES</span>
                          <span className={`tm-chev ${isSelected ? 'is-on' : ''}`}>›</span>
                        </div>
                      ) : (
                        <span className="tm-go">→</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════
              BOX 3: 3RD LEVEL SUB DROPDOWN BOX (OPENS AFTER CLICKING SUB-OPTION)
              ═══════════════════════════════════════════════════ */}
          {currentL2?.children && currentL2.children.length > 0 && (
            <div className="tm-box tm-pop ml-2 w-80 xl:w-[22rem] shrink-0">
              {/* Header */}
              <div className="tm-head">
                <span className="font-bold text-blue-700 truncate">{currentL2.title}</span>
                <Link
                  to={currentL2.link}
                  onClick={onClose}
                  className="tm-viewall"
                >
                  overview →
                </Link>
              </div>

              {/* 3rd Level Options */}
              <div className="space-y-1 max-h-[75vh] overflow-y-auto pr-0.5">
                {currentL2.children.map((child) => {
                  const isActive = location.pathname === child.link;

                  return (
                    <Link
                      key={child.id}
                      to={child.link}
                      onClick={onClose}
                      role="menuitem"
                      className={`tm-row tm-row-link group ${isActive ? 'is-current' : ''}`}
                    >
                      <div className="tm-title group-hover:text-blue-600 transition flex items-center justify-between">
                        <span>{child.title}</span>
                        <span className="text-[11px] text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                      </div>
                      {child.desc && (
                        <p className="tm-desc">{child.desc}</p>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MOBILE ACCORDION (Shown on Mobile when Menu is Open) */}
      {isOpen && (
        <div className="tm-mobile tm-pop lg:hidden absolute left-0 right-0 top-full mt-2 z-50 space-y-2">
          <div className="tm-head">
            <span>Topics Menu</span>
            <span className="tm-hint">Tap to expand <span aria-hidden="true">›</span></span>
          </div>

          <div className="space-y-1.5 max-h-[70vh] overflow-y-auto pr-1">
            {TOPICS_MENU_TREE.map((l1) => {
              const isL1Expanded = mobileExpanded1 === l1.id;
              const hasL1Children = l1.children && l1.children.length > 0;

              return (
                <div key={l1.id} className={`tm-m1 ${isL1Expanded ? 'is-open' : ''}`}>
                  <div
                    onClick={() => {
                      if (hasL1Children) {
                        setMobileExpanded1(isL1Expanded ? null : l1.id);
                      } else {
                        navigate(l1.link);
                        onClose();
                      }
                    }}
                    className="tm-m1-row"
                  >
                    <div className="flex items-center gap-2">
                      <span className="tm-icon tm-icon-sm">{l1.icon}</span>
                      <span>{l1.title}</span>
                      {l1.badge && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                          {l1.badge}
                        </span>
                      )}
                    </div>
                    {hasL1Children && (
                      <span className={`tm-chev ${isL1Expanded ? 'is-on' : ''}`}>
                        ›
                      </span>
                    )}
                  </div>

                  {/* Level 2 Submenu */}
                  {isL1Expanded && l1.children && (
                    <div className="tm-m2-wrap">
                      {l1.children.map((l2) => {
                        const isL2Expanded = mobileExpanded2 === l2.id;
                        const hasL2Children = l2.children && l2.children.length > 0;

                        return (
                          <div key={l2.id} className="tm-m2">
                            <div
                              onClick={() => {
                                if (hasL2Children) {
                                  setMobileExpanded2(isL2Expanded ? null : l2.id);
                                } else {
                                  navigate(l2.link);
                                  onClose();
                                }
                              }}
                              className="tm-m2-row"
                            >
                              <span>{l2.title}</span>
                              {hasL2Children && (
                                <span className={`tm-chev ${isL2Expanded ? 'is-on' : ''}`}>
                                  ›
                                </span>
                              )}
                            </div>

                            {/* Level 3 Submenu */}
                            {isL2Expanded && l2.children && (
                              <div className="tm-m3-wrap">
                                {l2.children.map((l3) => (
                                  <Link
                                    key={l3.id}
                                    to={l3.link}
                                    onClick={onClose}
                                    className="tm-m3"
                                  >
                                    • {l3.title}
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
