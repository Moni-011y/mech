import { Bolt, Box, CircleDot, Cog, Cylinder, Disc3, Hexagon, Layers, Link2, Orbit, Settings2, Wrench } from 'lucide-react';
import type { ComponentType } from 'react';
import { MODELS, PRESETS } from '../../utils/gearlab/registry';
import type { Category } from '../../utils/gearlab/types';
import { useGearLab } from './useGearLabStore';
import UploadPanel from './UploadPanel';
import DrawingGenerator from './DrawingGenerator';

const ICONS: Record<string, ComponentType<{ className?: string }>> = {
  spur: Cog,
  helical: Settings2,
  herringbone: Layers,
  bevel: Disc3,
  worm: Wrench,
  internal: CircleDot,
  pair: Cog,
  rack: Settings2,
  train: Link2,
  planetary: Orbit,
  shaft: Cylinder,
  bearing: CircleDot,
  pulley: Disc3,
  flange: Hexagon,
  coupling: Link2,
  boltnut: Bolt,
  housing: Box,
};

const CATS: Category[] = ['Gears', 'Gear systems', 'Components'];

export default function ModelSidebar() {
  const model = useGearLab((s) => s.model);
  const setModel = useGearLab((s) => s.setModel);
  const applyConfig = useGearLab((s) => s.applyConfig);

  return (
    <div className="flex flex-col gap-4">
      <UploadPanel />
      <DrawingGenerator />
      {CATS.map((cat) => (
        <section key={cat}>
          <h3 className="gl-section-title">{cat}</h3>
          <div className="gl-model-list">
            {MODELS.filter((m) => m.category === cat && m.id !== 'upload').map((m) => {
              const Icon = ICONS[m.id] ?? Cog;
              const active = m.id === model;
              return (
                <button key={m.id} onClick={() => setModel(m.id)} className={active ? 'gl-model gl-model--on' : 'gl-model'} title={m.description} aria-pressed={active}>
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{m.name}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <section>
        <h3 className="gl-section-title">
          Example presets <span className="ml-1 rounded bg-amber-100 px-1 py-px text-[9px] font-bold text-amber-700">EXAMPLES</span>
        </h3>
        <div className="flex flex-col gap-1">
          {PRESETS.map((p) => (
            <button key={p.id} onClick={() => applyConfig(p.model, p.params)} className="gl-preset" title="Load example values">
              <span className="text-[10px] font-bold uppercase tracking-wide text-blue-500">Example</span>
              <span className="truncate">{p.label}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
