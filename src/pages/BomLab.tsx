import { useState, useMemo } from 'react';
import Navbar from '../components/Navigation/Navbar';
import Footer from '../components/Navigation/Footer';

interface PartItem {
  id: string;
  name: string;
  material: string;
  quantity: number;
  volumeCm3: number;
  process: string;
}

const MATERIALS: Record<string, { density: number; costPerKg: number }> = {
  'Aluminum 6061-T6': { density: 2.7, costPerKg: 4.5 },
  'Steel AISI 1045': { density: 7.85, costPerKg: 1.8 },
  'Stainless Steel 304': { density: 8.0, costPerKg: 5.2 },
  'Brass C36000': { density: 8.5, costPerKg: 7.0 },
  'Titanium Gr5': { density: 4.43, costPerKg: 35.0 },
};

const PROCESSES: Record<string, number> = {
  'CNC Milling': 45.0,
  'CNC Turning': 35.0,
  'Laser Cutting': 25.0,
  '3D Printing (SLS)': 60.0,
};

export default function BomLab() {
  const [parts, setParts] = useState<PartItem[]>([
    { id: '1', name: 'Drive Shaft', material: 'Steel AISI 1045', quantity: 2, volumeCm3: 150, process: 'CNC Turning' },
    { id: '2', name: 'Spur Gear Z=40', material: 'Stainless Steel 304', quantity: 4, volumeCm3: 85, process: 'CNC Milling' },
    { id: '3', name: 'Housing Bracket', material: 'Aluminum 6061-T6', quantity: 1, volumeCm3: 320, process: 'CNC Milling' },
  ]);

  const [newName, setNewName] = useState('');
  const [newMat, setNewMat] = useState('Aluminum 6061-T6');
  const [newQty, setNewQty] = useState(1);
  const [newVol, setNewVol] = useState(100);
  const [newProcess, setNewProcess] = useState('CNC Milling');

  const addPart = () => {
    if (!newName.trim()) return;
    const item: PartItem = {
      id: Date.now().toString(),
      name: newName.trim(),
      material: newMat,
      quantity: newQty,
      volumeCm3: newVol,
      process: newProcess,
    };
    setParts([...parts, item]);
    setNewName('');
  };

  const removePart = (id: string) => {
    setParts(parts.filter((p) => p.id !== id));
  };

  const summary = useMemo(() => {
    let totalMassKg = 0;
    let totalMaterialCost = 0;
    let totalMfgCost = 0;

    parts.forEach((p) => {
      const mat = MATERIALS[p.material] || MATERIALS['Steel AISI 1045'];
      const massPerUnitKg = (p.volumeCm3 * mat.density) / 1000;
      const matCost = massPerUnitKg * mat.costPerKg * p.quantity;
      const mfgRate = PROCESSES[p.process] || 40;
      const mfgCost = (massPerUnitKg * 2.5 + mfgRate * 0.2) * p.quantity;

      totalMassKg += massPerUnitKg * p.quantity;
      totalMaterialCost += matCost;
      totalMfgCost += mfgCost;
    });

    return {
      totalMassKg,
      totalMaterialCost,
      totalMfgCost,
      totalEstCost: totalMaterialCost + totalMfgCost,
    };
  }, [parts]);

  return (
    <div className="flex flex-col min-h-screen bg-background text-text-primary">
      <Navbar />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 flex-1">
        {/* Page Header */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider">
            Manufacturing Costing &amp; Mass Estimation
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-tech">
            Bill of Materials (BOM) Calculator
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Add mechanical components, assign engineering materials and manufacturing processes, and compute live assembly mass and estimated production costs.
          </p>
        </div>

        {/* Top Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Components</span>
            <div className="text-2xl font-black text-slate-900 mt-1 font-tech">
              {parts.reduce((acc, p) => acc + p.quantity, 0)} pcs
            </div>
          </div>
          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Assembly Weight</span>
            <div className="text-2xl font-black text-blue-600 mt-1 font-tech">
              {summary.totalMassKg.toFixed(2)} kg
            </div>
          </div>
          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Raw Material Cost</span>
            <div className="text-2xl font-black text-slate-900 mt-1 font-tech">
              ${summary.totalMaterialCost.toFixed(2)}
            </div>
          </div>
          <div className="p-5 bg-blue-50 rounded-2xl border border-blue-200 shadow-sm">
            <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">Est. Production Cost</span>
            <div className="text-2xl sm:text-3xl font-black text-blue-700 mt-1 font-tech">
              ${summary.totalEstCost.toFixed(2)}
            </div>
          </div>
        </div>

        {/* Add Component Form */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Add Part to Bill of Materials</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Part Name</label>
              <input
                type="text"
                placeholder="e.g. Pinion Shaft"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Material</label>
              <select
                value={newMat}
                onChange={(e) => setNewMat(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none"
              >
                {Object.keys(MATERIALS).map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Volume (cm³)</label>
              <input
                type="number"
                value={newVol}
                onChange={(e) => setNewVol(Number(e.target.value))}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Manufacturing Process</label>
              <select
                value={newProcess}
                onChange={(e) => setNewProcess(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none"
              >
                {Object.keys(PROCESSES).map((proc) => (
                  <option key={proc} value={proc}>{proc}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Quantity</label>
              <input
                type="number"
                min={1}
                value={newQty}
                onChange={(e) => setNewQty(Number(e.target.value))}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none"
              />
            </div>
            <button
              onClick={addPart}
              className="w-full bg-blue-600 hover:bg-blue-700 font-bold text-white py-2 px-4 rounded-lg text-sm transition shadow-sm"
            >
              + Add Part
            </button>
          </div>
        </div>

        {/* Part List Table */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[700px]">
              <thead className="bg-slate-50 text-xs font-bold text-slate-600 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Item Name</th>
                  <th className="py-3.5 px-4">Material</th>
                  <th className="py-3.5 px-4">Qty</th>
                  <th className="py-3.5 px-4">Unit Vol.</th>
                  <th className="py-3.5 px-4">Unit Weight</th>
                  <th className="py-3.5 px-4">Mfg Process</th>
                  <th className="py-3.5 px-4">Est. Unit Cost</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parts.map((p) => {
                  const mat = MATERIALS[p.material] || MATERIALS['Steel AISI 1045'];
                  const weight = (p.volumeCm3 * mat.density) / 1000;
                  const matCost = weight * mat.costPerKg;
                  const mfgRate = PROCESSES[p.process] || 40;
                  const unitCost = matCost + (weight * 2.5 + mfgRate * 0.2);

                  return (
                    <tr key={p.id} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-4 font-semibold text-slate-900">{p.name}</td>
                      <td className="py-3 px-4 text-slate-600">{p.material}</td>
                      <td className="py-3 px-4 font-mono text-slate-700">{p.quantity}</td>
                      <td className="py-3 px-4 font-mono text-slate-700">{p.volumeCm3} cm³</td>
                      <td className="py-3 px-4 font-mono font-semibold text-blue-600">{weight.toFixed(3)} kg</td>
                      <td className="py-3 px-4 text-slate-600">{p.process}</td>
                      <td className="py-3 px-4 font-mono font-bold text-blue-700">${unitCost.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => removePart(p.id)}
                          className="text-xs text-red-600 hover:text-red-700 hover:underline font-semibold"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
