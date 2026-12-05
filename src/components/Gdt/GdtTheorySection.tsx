import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import WhatIsGdtSection from './WhatIsGdtSection';
import AsmeY145Section from './AsmeY145Section';
import FcfSection from './FcfSection';
import DrfSection from './DrfSection';
import MmcSection from './MmcSection';
import LmcSection from './LmcSection';
import GdtTopicConstellation, { type ConstellationTopic } from './GdtTopicConstellation';

type TheoryTabId = 'what-is-gdt' | 'asme-y145' | 'fcf' | 'datums' | 'mmc' | 'lmc';

const THEORY_TABS: (ConstellationTopic & { id: TheoryTabId })[] = [
  { id: 'what-is-gdt', number: 1, label: 'What is GD&T?', shape: 'document' },
  { id: 'asme-y145', number: 2, label: 'ASME Y14.5 Standard', shape: 'seal' },
  { id: 'fcf', number: 3, label: 'Feature Control Frame', shape: 'fcf' },
  { id: 'datums', number: 4, label: 'Datum Reference Frame', shape: 'datum' },
  { id: 'mmc', number: 5, label: 'MMC – Maximum Material Condition', shape: 'mmc' },
  { id: 'lmc', number: 6, label: 'LMC – Least Material Condition', shape: 'lmc' },
];

export const GdtTheorySection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TheoryTabId | null>('what-is-gdt');

  const activeTopic = THEORY_TABS.find((t) => t.id === activeTab) ?? null;

  const handleSelect = (id: string) => {
    setActiveTab((current) => (current === id ? null : (id as TheoryTabId)));
  };

  return (
    <div className="w-full flex flex-col gap-8 font-mono text-slate-800">
      {/* ── INTERACTIVE 3D GD&T TOPIC CONSTELLATION ── */}
      <GdtTopicConstellation topics={THEORY_TABS} activeId={activeTab} onSelect={handleSelect} />

      <AnimatePresence mode="wait">
        {activeTopic && (
          <motion.div
            key={activeTopic.id}
            initial={{ opacity: 0, height: 0, y: -12 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -12 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            style={{ overflow: 'hidden' }}
          >
            {/* panel header — bridges the dark 3D stage with the light content below */}
            <div className="flex items-center justify-between gap-3 rounded-t-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-cyan-950 px-5 py-3 border border-b-0 border-cyan-500/30">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-500/20 border border-cyan-400/60 text-xs font-bold text-cyan-300">
                  {activeTopic.number}
                </span>
                <span className="text-sm font-bold tracking-wide text-cyan-100">{activeTopic.label}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab(null)}
                aria-label="Collapse topic content"
                className="flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-slate-800/60 px-2.5 py-1 text-[11px] font-bold text-cyan-300/80 hover:text-cyan-200 hover:border-cyan-400/60 transition"
              >
                ✕ Close
              </button>
            </div>
            <div className="rounded-b-2xl border border-t-0 border-cyan-500/30 bg-white p-0.5">
              {activeTopic.id === 'what-is-gdt' && <WhatIsGdtSection />}
              {activeTopic.id === 'asme-y145' && <AsmeY145Section />}
              {activeTopic.id === 'fcf' && <FcfSection />}
              {activeTopic.id === 'datums' && <DrfSection />}
              {activeTopic.id === 'mmc' && <MmcSection />}
              {activeTopic.id === 'lmc' && <LmcSection />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!activeTopic && (
        <div className="text-center py-6 rounded-2xl border border-dashed border-slate-300 text-slate-400 text-sm">
          Select a topic above to view its detailed explanation.
        </div>
      )}
    </div>
  );
};

export default GdtTheorySection;
