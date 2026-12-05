import { Link } from 'react-router-dom';
import Navbar from '../components/Navigation/Navbar';
import Footer from '../components/Navigation/Footer';

export default function SheetMetal() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-text-primary">
      <Navbar />

      <main className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-16 my-auto text-center space-y-6 flex-1 flex flex-col justify-center">
        <div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold tracking-wider uppercase">
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
            Module Under Active Development
          </div>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight font-tech">
          Sheet Metal Design &amp; Fabrication Lab
        </h1>

        <p className="text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
          Interactive Bend Allowance, K-Factor calculations, Sheet Unfolding, Edge Flange design, and Punching Tool pattern visualizer coming in the next release.
        </p>

        <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm max-w-md w-full mx-auto space-y-3 font-mono text-xs text-left">
          <div className="flex justify-between border-b border-slate-100 pb-2.5">
            <span className="text-slate-500">Planned Feature</span>
            <span className="text-blue-600 font-bold">K-Factor Calculator</span>
          </div>
          <div className="flex justify-between border-b border-slate-100 pb-2.5">
            <span className="text-slate-500">Bend Radius Calculation</span>
            <span className="text-blue-600 font-bold">BA = π(R + K×T) × (A/180)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">3D Unfolded Flat Pattern</span>
            <span className="text-indigo-600 font-bold">WebGL Preview</span>
          </div>
        </div>

        <div className="pt-2">
          <Link
            to="/gear-lab"
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl transition shadow-sm inline-flex items-center gap-2"
          >
            Explore 3D Gear Lab Instead →
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
