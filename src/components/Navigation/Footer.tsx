import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { StaggerContainer, StaggerItem, JITTER_EASE } from '../Motion/MotionPrimitives';

export default function Footer() {
  return (
    <motion.footer
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, ease: JITTER_EASE }}
      className="bg-slate-950 text-slate-200 pt-14 pb-8 border-t border-slate-900 mt-auto"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <StaggerContainer staggerDelay={0.07} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 sm:gap-8">
          {/* Col 1: Brand */}
          <StaggerItem className="space-y-4">
            <Link to="/" className="flex items-center space-x-3 group">
              <img
                src="/lasak-logo.png"
                alt="Lasak Edu"
                className="h-11 w-11 object-contain rounded-xl bg-white p-1 group-hover:scale-105 transition-transform"
              />
              <div>
                <span className="text-lg font-black tracking-tight text-white block leading-none font-tech">
                  MECH INDUSTRIAL
                </span>
                <span className="text-[11px] text-slate-400 font-semibold block mt-0.5">
                  CAD &amp; Mechanical Platform
                </span>
              </div>
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed">
              Interactive mechanical engineering education combining WebGL 3D CAD models, industrial design workflows, and ASME/ISO standards.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs font-mono text-blue-400">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              ASME Y14.5 · ISO 1101 · ISO 286
            </div>
          </StaggerItem>

          {/* Col 2: Workflows & Projects */}
          <StaggerItem>
            <h2 className="text-base font-bold text-white mb-5 flex items-center gap-2">
              <span className="w-6 h-1 bg-blue-600 rounded-full" />
              Workflows &amp; Projects
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <Link to="/workflow?tab=design-engineer" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  Design Engineer Pipeline (11 Stages)
                </Link>
              </li>
              <li>
                <Link to="/workflow?tab=drafting" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  Engineering Drafting (10 Stages)
                </Link>
              </li>
              <li>
                <Link to="/workflow?tab=analyse-project" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  FEA &amp; Analysis Workflow (8 Stages)
                </Link>
              </li>
              <li>
                <Link to="/projects?tab=reverse-engineering" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  Reverse Engineering Case Study
                </Link>
              </li>
              <li>
                <Link to="/projects?tab=npd" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  New Product Development
                </Link>
              </li>
            </ul>
          </StaggerItem>

          {/* Col 3: Engineering Topics */}
          <StaggerItem>
            <h2 className="text-base font-bold text-white mb-5 flex items-center gap-2">
              <span className="w-6 h-1 bg-blue-600 rounded-full" />
              Engineering Topics
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <Link to="/topics/engineering-drafting" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  Engineering Drafting &amp; Views
                </Link>
              </li>
              <li>
                <Link to="/topics/gears" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  Gears Hub &amp; Calculations
                </Link>
              </li>
              <li>
                <Link to="/topics/bom/types" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  Bill of Materials (EBOM / MBOM)
                </Link>
              </li>
              <li>
                <Link to="/topics/title-block" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  Title Block Studio
                </Link>
              </li>
              <li>
                <Link to="/topics/engineering-analysis" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  Engineering Analysis (FEA)
                </Link>
              </li>
              <li>
                <Link to="/topics/sheet-metal" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  Sheet Metal Design
                </Link>
              </li>
              <li>
                <Link to="/topics/plm" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  Product Lifecycle Management
                </Link>
              </li>
              <li>
                <Link to="/topics/pdm" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  Product Data Management
                </Link>
              </li>
            </ul>
          </StaggerItem>

          {/* Col 4: Interactive Labs & Standards */}
          <StaggerItem>
            <h2 className="text-base font-bold text-white mb-5 flex items-center gap-2">
              <span className="w-6 h-1 bg-blue-600 rounded-full" />
              Interactive Labs
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <Link to="/gear-lab" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  3D Involute Gear Lab
                </Link>
              </li>
              <li>
                <Link to="/gdt-lab" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  GD&amp;T FCF Interactive Lab
                </Link>
              </li>
              <li>
                <Link to="/standards/gdt" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  GD&amp;T Fundamentals (14 Controls)
                </Link>
              </li>
              <li>
                <Link to="/standards/tolerance" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  Limits, Fits &amp; Tolerance 3D
                </Link>
              </li>
              <li>
                <Link to="/bom-calculator" className="inline-block hover:text-white hover:translate-x-1 transition-all">
                  BOM Cost &amp; Mass Calculator
                </Link>
              </li>
            </ul>
          </StaggerItem>
        </StaggerContainer>

        <div className="mt-10 pt-6 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Mech Industrial Platform. Unified with the Lasak EDU Engineering Design System.</p>
          <p className="font-mono text-[11px] text-slate-500">Educational CAD/CAE Visualization Suite</p>
        </div>
      </div>
    </motion.footer>
  );
}
