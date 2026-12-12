import { Link } from 'react-router-dom';
import Navbar from '../components/Navigation/Navbar';
import Footer from '../components/Navigation/Footer';
import {
  StaggerContainer,
  StaggerItem,
  MagneticButton,
  ScrollReveal,
} from '../components/Motion/MotionPrimitives';
import ScrollVideoHero from '../components/Home/ScrollVideoHero';
import AboutLasakSection from '../components/Home/AboutLasakSection';

export default function Home() {
  const platformStats = [
    { value: '11', label: 'Pipeline Stages' },
    { value: '14', label: 'GD&T Controls' },
    { value: '6', label: 'Gear Geometries' },
    { value: '5', label: 'Case Studies' },
    { value: 'ISO / ASME', label: 'Standards' },
    { value: '3D WebGL', label: 'Interactive Labs' },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-background text-text-primary">
      <Navbar />

      {/* Hero — scroll-driven cinematic engineering animation */}
      <ScrollVideoHero />

      {/* About LASAK EDU — institute introduction (replaces Core Information Architecture) */}
      <AboutLasakSection />

      {/* Platform Highlights Strip */}
      <section className="py-10 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <StaggerContainer staggerDelay={0.05} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 text-center">
            {platformStats.map((stat) => (
              <StaggerItem key={stat.label}>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-white hover:shadow-sm transition-all duration-200">
                  <p className="text-xl sm:text-2xl font-black text-blue-600 font-tech">{stat.value}</p>
                  <p className="text-[11px] font-bold text-slate-600 mt-1 uppercase tracking-wider">{stat.label}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Bottom CTA Section matching Lasak EDU */}
      <ScrollReveal className="py-14 bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-black font-tech tracking-tight">
            Ready to Explore the Design Engineering Pipeline?
          </h2>
          <p className="text-slate-200 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Walk through all 11 industrial product development stages, inspect GD&amp;T callouts in 3D, or calculate ISO 286 shaft-hole tolerances in real time.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <MagneticButton>
              <Link
                to="/workflow?tab=design-engineer"
                className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-md transition-all text-sm inline-block"
              >
                Open Design Engineer Workflow
              </Link>
            </MagneticButton>
            <MagneticButton>
              <Link
                to="/standards/gdt"
                className="px-6 py-3 bg-white hover:bg-slate-100 text-slate-900 font-bold rounded-xl shadow-md transition-all text-sm inline-block"
              >
                Launch GD&amp;T 3D Fundamentals
              </Link>
            </MagneticButton>
          </div>
        </div>
      </ScrollReveal>

      <Footer />
    </div>
  );
}
