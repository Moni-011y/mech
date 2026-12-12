import { create } from 'zustand';
import { MODEL_BY_ID, MODELS, defaultParams, sanitize } from '../../utils/gearlab/registry';
import type { Params, ParamValue } from '../../utils/gearlab/types';

export type ViewName = 'iso' | 'front' | 'top' | 'side';

export interface SavedConfig {
  id: string;
  name: string;
  model: string;
  params: Params;
  savedAt: number;
}

const SAVED_KEY = 'mech.gearlab.saved.v1';
const CURRENT_KEY = 'mech.gearlab.current.v1';

const loadSaved = (): SavedConfig[] => {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    const arr = raw ? (JSON.parse(raw) as SavedConfig[]) : [];
    return arr.filter((c) => c && MODEL_BY_ID[c.model]).map((c) => ({ ...c, params: sanitize(MODEL_BY_ID[c.model], c.params) }));
  } catch {
    return [];
  }
};

const loadCurrent = (): { model: string; params: Record<string, Params> } => {
  const params: Record<string, Params> = Object.fromEntries(MODELS.map((m) => [m.id, defaultParams(m)]));
  try {
    const raw = localStorage.getItem(CURRENT_KEY);
    if (raw) {
      const c = JSON.parse(raw) as { model: string; params: Record<string, Params> };
      for (const m of MODELS) if (c.params?.[m.id]) params[m.id] = sanitize(m, c.params[m.id]);
      if (MODEL_BY_ID[c.model]) return { model: c.model, params };
    }
  } catch {
    /* ignore corrupt storage */
  }
  return { model: 'spur', params };
};

interface State {
  model: string;
  params: Record<string, Params>;
  wireframe: boolean;
  dims: boolean;
  grid: boolean;
  animate: boolean;
  speed: number;
  view: { name: ViewName | 'fit'; nonce: number };
  saved: SavedConfig[];
  compareA: string;
  compareB: string;
  setModel: (id: string) => void;
  setParam: (key: string, v: ParamValue) => void;
  resetParams: () => void;
  applyConfig: (model: string, params: Params) => void;
  toggle: (k: 'wireframe' | 'dims' | 'grid' | 'animate') => void;
  setSpeed: (s: number) => void;
  requestView: (name: ViewName | 'fit') => void;
  saveCurrent: (name: string) => SavedConfig;
  deleteSaved: (id: string) => void;
  setCompare: (slot: 'A' | 'B', id: string) => void;
}

const init = loadCurrent();

const persistCurrent = (s: Pick<State, 'model' | 'params'>) => {
  try {
    localStorage.setItem(CURRENT_KEY, JSON.stringify({ model: s.model, params: s.params }));
  } catch {
    /* storage full / disabled */
  }
};
const persistSaved = (saved: SavedConfig[]) => {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
  } catch {
    /* ignore */
  }
};

export const useGearLab = create<State>((set, get) => ({
  model: init.model,
  params: init.params,
  wireframe: false,
  dims: true,
  grid: true,
  animate: false,
  speed: 1,
  view: { name: 'fit', nonce: 0 },
  saved: loadSaved(),
  compareA: 'current',
  compareB: '',
  setModel: (id) => {
    if (!MODEL_BY_ID[id]) return;
    set((s) => ({ model: id, view: { name: 'fit', nonce: s.view.nonce + 1 } }));
    persistCurrent(get());
  },
  setParam: (key, v) => {
    set((s) => ({ params: { ...s.params, [s.model]: { ...s.params[s.model], [key]: v } } }));
    persistCurrent(get());
  },
  resetParams: () => {
    set((s) => ({ params: { ...s.params, [s.model]: defaultParams(MODEL_BY_ID[s.model]) }, view: { name: 'fit', nonce: s.view.nonce + 1 } }));
    persistCurrent(get());
  },
  applyConfig: (model, params) => {
    const def = MODEL_BY_ID[model];
    if (!def) return;
    set((s) => ({ model, params: { ...s.params, [model]: sanitize(def, params) }, view: { name: 'fit', nonce: s.view.nonce + 1 } }));
    persistCurrent(get());
  },
  toggle: (k) => set((s) => ({ [k]: !s[k] }) as Partial<State>),
  setSpeed: (speed) => set({ speed }),
  requestView: (name) => set((s) => ({ view: { name, nonce: s.view.nonce + 1 } })),
  saveCurrent: (name) => {
    const s = get();
    const cfg: SavedConfig = {
      id: Math.random().toString(36).slice(2, 10),
      name: name.trim() || `${MODEL_BY_ID[s.model].name} ${new Date().toLocaleString()}`,
      model: s.model,
      params: { ...s.params[s.model] },
      savedAt: Date.now(),
    };
    const saved = [cfg, ...s.saved].slice(0, 50);
    persistSaved(saved);
    set({ saved, compareB: s.compareB || cfg.id });
    return cfg;
  },
  deleteSaved: (id) => {
    const saved = get().saved.filter((c) => c.id !== id);
    persistSaved(saved);
    set((s) => ({ saved, compareA: s.compareA === id ? 'current' : s.compareA, compareB: s.compareB === id ? '' : s.compareB }));
  },
  setCompare: (slot, id) => set(slot === 'A' ? { compareA: id } : { compareB: id }),
}));
