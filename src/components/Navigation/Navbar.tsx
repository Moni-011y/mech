import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import SearchModal from '../Search/SearchModal';
import TopicsMegaMenu from './TopicsMegaMenu';
import StandardsDropdown from './StandardsDropdown';
import { JITTER_EASE } from '../Motion/MotionPrimitives';
import { useAuth } from '../../auth/AuthProvider';

export default function Navbar() {
  const { username, session, signOut } = useAuth();
  const accountName = username ?? session?.user.email ?? '';
  const location = useLocation();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [activeDropdown, setActiveDropdown] = useState<'workflow' | 'projects' | 'topics' | 'standards' | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);

  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const update = () => setHeaderHeight(el.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const workflowOptions = [
    {
      title: 'DESIGN ENGINEER',
      subtitle: 'From Customer Requirement to Final Production',
      stages: '11 Stages',
      icon: '⚙️',
      link: '/workflow?tab=design-engineer',
    },
    {
      title: 'DRAFTING',
      subtitle: 'From 3D Model to Manufacturing-Ready Engineering Drawing',
      stages: '10 Stages',
      icon: '📐',
      link: '/workflow?tab=drafting',
    },
    {
      title: 'ANALYSE PROJECT WORKFLOW',
      subtitle: 'Validate the Design Before Manufacturing (FEA/CFD)',
      stages: '8 Stages',
      icon: '📊',
      link: '/workflow?tab=analyse-project',
    },
  ];

  const projectOptions = [
    {
      num: '01',
      title: 'REVERSE ENGINEERING',
      subtitle: 'Recovering Engineering Data from an Existing Product',
      icon: '🔍',
      link: '/projects?tab=reverse-engineering',
    },
    {
      num: '02',
      title: 'RETROFITTING PROJECTS',
      subtitle: 'Upgrading Existing Machines and Systems',
      icon: '🔧',
      link: '/projects?tab=retrofitting',
    },
    {
      num: '03',
      title: 'PATENT PROJECT DEVELOPMENT',
      subtitle: 'Specialized Wheelchair Development & IP Protection',
      icon: '📜',
      link: '/projects?tab=patent-project',
    },
    {
      num: '04',
      title: 'NEW PRODUCT DEVELOPMENT',
      subtitle: 'From Idea to Commercial Product',
      icon: '🚀',
      link: '/projects?tab=npd',
    },
    {
      num: '05',
      title: 'INDUSTRIAL 3D MODELING',
      subtitle: 'Creating Virtual Representations of Physical Components',
      icon: '📦',
      link: '/projects?tab=3d-modeling',
    },
  ];


  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <>
      {/* Spacer reserving the header's height in document flow, since the header itself is fixed */}
      <div style={{ height: headerHeight }} aria-hidden="true" />
      <motion.header
        ref={headerRef}
        initial={{ y: -12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: JITTER_EASE }}
        className="fixed top-0 inset-x-0 w-full z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm"
      >
        {/* Main Navbar */}
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Logo & Brand */}
            <Link to="/" className="flex items-center space-x-3 group shrink-0">
              <img
                src="/lasak-logo.png"
                alt="Lasak Edu"
                className="h-11 w-11 object-contain group-hover:scale-105 transition-transform"
              />
              <div>
                <span className="text-base sm:text-lg font-black tracking-tight text-slate-900 block leading-none font-tech">
                  MECH INDUSTRIAL
                </span>
                <span className="text-[11px] text-slate-500 font-semibold tracking-wide block mt-0.5">
                  CAD &amp; Mechanical Platform
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden lg:flex items-center space-x-1" ref={dropdownRef}>
              <Link
                to="/"
                className={`relative px-3 py-2 rounded-lg text-sm font-bold transition-colors ${
                  isActive('/')
                    ? 'text-blue-600'
                    : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
                }`}
              >
                {isActive('/') && (
                  <motion.span
                    layoutId="navActivePill"
                    transition={{ duration: 0.25, ease: JITTER_EASE }}
                    className="absolute inset-0 rounded-lg bg-blue-50 -z-10"
                  />
                )}
                Home
              </Link>

              {/* WORKFLOW Dropdown */}
              <div className="relative" onMouseEnter={() => setActiveDropdown('workflow')}>
                <button
                  onClick={() => setActiveDropdown(activeDropdown === 'workflow' ? null : 'workflow')}
                  className={`relative px-3 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-1 ${
                    isActive('/workflow')
                      ? 'text-blue-600'
                      : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
                  }`}
                >
                  {isActive('/workflow') && (
                    <motion.span
                      layoutId="navActivePill"
                      transition={{ duration: 0.25, ease: JITTER_EASE }}
                      className="absolute inset-0 rounded-lg bg-blue-50 -z-10"
                    />
                  )}
                  Workflow
                  <span className={`text-[10px] transition-transform duration-200 ${activeDropdown === 'workflow' ? 'rotate-180' : ''}`}>▾</span>
                </button>

                <AnimatePresence>
                  {activeDropdown === 'workflow' && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: JITTER_EASE }}
                      onMouseLeave={() => setActiveDropdown(null)}
                      className="absolute left-0 top-full mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl ring-1 ring-black/5 p-2 z-50"
                    >
                      <div className="px-3 py-2 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Industrial Engineering Workflows (Ch. 1 &amp; 7)
                      </div>
                      <div className="space-y-1 mt-1.5">
                        {workflowOptions.map((opt) => (
                          <Link
                            key={opt.title}
                            to={opt.link}
                            onClick={() => setActiveDropdown(null)}
                            className="p-2.5 rounded-lg hover:bg-slate-50 border border-transparent hover:border-blue-200 transition flex items-start gap-3 group"
                          >
                            <span className="text-lg bg-blue-50 text-blue-600 p-2 rounded-lg border border-blue-100 shrink-0 transition-transform duration-200 group-hover:scale-105">
                              {opt.icon}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition">
                                  {opt.title}
                                </h4>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 shrink-0">
                                  {opt.stages}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5 leading-snug">{opt.subtitle}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* PROJECTS Dropdown */}
              <div className="relative" onMouseEnter={() => setActiveDropdown('projects')}>
                <button
                  onClick={() => setActiveDropdown(activeDropdown === 'projects' ? null : 'projects')}
                  className={`relative px-3 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-1 ${
                    isActive('/projects')
                      ? 'text-blue-600'
                      : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
                  }`}
                >
                  {isActive('/projects') && (
                    <motion.span
                      layoutId="navActivePill"
                      transition={{ duration: 0.25, ease: JITTER_EASE }}
                      className="absolute inset-0 rounded-lg bg-blue-50 -z-10"
                    />
                  )}
                  Projects
                  <span className={`text-[10px] transition-transform duration-200 ${activeDropdown === 'projects' ? 'rotate-180' : ''}`}>▾</span>
                </button>

                <AnimatePresence>
                  {activeDropdown === 'projects' && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: JITTER_EASE }}
                      onMouseLeave={() => setActiveDropdown(null)}
                      className="absolute left-0 top-full mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl ring-1 ring-black/5 p-2 z-50"
                    >
                      <div className="px-3 py-2 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Industrial Projects &amp; Case Studies
                      </div>
                      <div className="space-y-1 mt-1.5">
                        {projectOptions.map((opt) => (
                          <Link
                            key={opt.num}
                            to={opt.link}
                            onClick={() => setActiveDropdown(null)}
                            className="p-2.5 rounded-lg hover:bg-slate-50 border border-transparent hover:border-blue-200 transition flex items-start gap-3 group"
                          >
                            <span className="text-xs font-mono font-bold px-2 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-100 shrink-0 transition-transform duration-200 group-hover:scale-105">
                              {opt.num}
                            </span>
                            <div>
                              <h4 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition">
                                {opt.title}
                              </h4>
                              <p className="text-xs text-slate-500 mt-0.5 leading-snug">{opt.subtitle}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* TOPICS Dropdown (Mega Menu) */}
              <TopicsMegaMenu
                isOpen={activeDropdown === 'topics'}
                onClose={() => setActiveDropdown(null)}
                onToggle={() => setActiveDropdown(activeDropdown === 'topics' ? null : 'topics')}
              />

              {/* INDUSTRIAL STANDARDS Dropdown */}
              <StandardsDropdown
                isOpen={activeDropdown === 'standards'}
                onClose={() => setActiveDropdown(null)}
                onToggle={() => setActiveDropdown(activeDropdown === 'standards' ? null : 'standards')}
              />

              <Link
                to="/bom-calculator"
                className={`relative px-3 py-2 rounded-lg text-sm font-bold transition-colors ${
                  isActive('/bom-calculator')
                    ? 'text-blue-600'
                    : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
                }`}
              >
                {isActive('/bom-calculator') && (
                  <motion.span
                    layoutId="navActivePill"
                    transition={{ duration: 0.25, ease: JITTER_EASE }}
                    className="absolute inset-0 rounded-lg bg-blue-50 -z-10"
                  />
                )}
                BOM Lab
              </Link>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setIsSearchOpen(true)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-blue-300 text-xs font-medium transition"
              >
                <svg className="w-3.5 h-3.5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <span className="hidden sm:inline">Search CAD &amp; Topics...</span>
                <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-white text-slate-500 rounded border border-slate-200">
                  ⌘K
                </kbd>
              </button>

              <Link
                to="/gear-lab"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm whitespace-nowrap"
              >
                3D Gear Lab
              </Link>

              {/* Account: who is signed in, and log out */}
              {session && (
                <div className="hidden md:flex items-center gap-2 pl-1">
                  <span className="max-w-[9rem] truncate text-xs font-semibold text-slate-600" title={accountName}>
                    {accountName}
                  </span>
                  <button
                    onClick={() => signOut()}
                    className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-red-300 hover:text-red-600 transition"
                  >
                    Log out
                  </button>
                </div>
              )}

              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label="Toggle mobile menu"
                aria-expanded={isMobileMenuOpen}
                className="lg:hidden p-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 hover:text-blue-600 hover:bg-slate-100 transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {isMobileMenuOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </button>
            </div>
          </div>

          {/* Mobile Navigation Drawer */}
          {isMobileMenuOpen && (
            <div className="lg:hidden mt-3 pt-3 border-t border-slate-200 space-y-2 animate-fadeIn">
              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <Link to="/" onClick={() => setIsMobileMenuOpen(false)} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 hover:text-blue-600">Home</Link>
                <Link to="/workflow" onClick={() => setIsMobileMenuOpen(false)} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 hover:text-blue-600">Workflow</Link>
                <Link to="/projects" onClick={() => setIsMobileMenuOpen(false)} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 hover:text-blue-600">Projects</Link>
                <Link to="/topics" onClick={() => setIsMobileMenuOpen(false)} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 hover:text-blue-600">Topics</Link>
                <Link to="/standards/tolerance" onClick={() => setIsMobileMenuOpen(false)} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 hover:text-blue-600">Tolerance</Link>
                <Link to="/standards/gdt" onClick={() => setIsMobileMenuOpen(false)} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 hover:text-blue-600">GD&amp;T</Link>
                <Link to="/bom-calculator" onClick={() => setIsMobileMenuOpen(false)} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 hover:text-blue-600">BOM Lab</Link>
                <Link to="/gear-lab" onClick={() => setIsMobileMenuOpen(false)} className="p-2.5 rounded-lg bg-blue-600 text-white text-center">3D Gear Lab</Link>
              </div>
              {session && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs">
                  <span className="truncate font-semibold text-slate-700">Signed in as {accountName}</span>
                  <button onClick={() => { setIsMobileMenuOpen(false); signOut(); }} className="shrink-0 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:text-red-600">
                    Log out
                  </button>
                </div>
              )}
            </div>
          )}
        </nav>
      </motion.header>

      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}
