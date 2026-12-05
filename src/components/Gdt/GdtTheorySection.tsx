import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import WhatIsGdtSection from './WhatIsGdtSection';
import AsmeY145Section from './AsmeY145Section';
import FcfSection from './FcfSection';
import DrfSection from './DrfSection';
import MmcSection from './MmcSection';
import LmcSection from './LmcSection';
import GdtBearingTopicScene, { type GdtTopic } from './GdtBearingTopicScene';

type TheoryTabId = 'what-is-gdt' | 'asme-y145' | 'fcf' | 'datums' | 'mmc' | 'lmc';

const THEORY_TABS: (GdtTopic & { id: TheoryTabId })[] = [
  { id: 'what-is-gdt', number: 1, label: 'What is GD&T?' },
  { id: 'asme-y145', number: 2, label: 'ASME Y14.5 Standard' },
  { id: 'fcf', number: 3, label: 'Feature Control Frame' },
  { id: 'datums', number: 4, label: 'Datum Reference Frame' },
  { id: 'mmc', number: 5, label: 'MMC – Maximum Material Condition' },
  { id: 'lmc', number: 6, label: 'LMC – Least Material Condition' },
];

export const GdtTheorySection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TheoryTabId | null>(null);

  const activeTopic = THEORY_TABS.find((t) => t.id === activeTab) ?? null;

  const handleSelect = (id: string) => {
    setActiveTab((current) => (current === id ? null : (id as TheoryTabId)));
  };

  const handleClose = () => setActiveTab(null);

  // Lock page scroll while the full-screen topic panel is open.
  useEffect(() => {
    if (!activeTopic) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activeTopic]);

  return (
    <div className="w-full flex flex-col gap-8 font-mono text-slate-800">
      {/* ── CINEMATIC 3D BEARING + SIX TOPIC PLATFORM SCENE ── */}
      <GdtBearingTopicScene topics={THEORY_TABS} activeId={activeTab} onSelect={handleSelect} />

      <div className="text-center py-6 rounded-2xl border border-dashed border-slate-300 text-slate-400 text-sm">
        Select a topic ball above to view its detailed explanation.
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {activeTopic && (
              <motion.div
                key={activeTopic.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="fixed inset-0 z-50 flex flex-col bg-slate-950/90 backdrop-blur-sm"
                role="dialog"
                aria-modal="true"
                aria-label={activeTopic.label}
              >
                {/* panel header */}
                <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-cyan-500/30 bg-gradient-to-r from-slate-900 via-slate-900 to-cyan-950 shrink-0">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-500/20 border border-cyan-400/60 text-xs font-bold text-cyan-300">
                      {activeTopic.number}
                    </span>
                    <span className="text-sm font-bold tracking-wide text-cyan-100">{activeTopic.label}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close topic content"
                    className="flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-slate-800/60 px-2.5 py-1 text-[11px] font-bold text-cyan-300/80 hover:text-cyan-200 hover:border-cyan-400/60 transition"
                  >
                    ✕ Close
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto bg-white p-0.5">
                  <div className="mx-auto max-w-4xl">
                    {activeTopic.id === 'what-is-gdt' && <WhatIsGdtSection />}
                    {activeTopic.id === 'asme-y145' && <AsmeY145Section />}
                    {activeTopic.id === 'fcf' && <FcfSection />}
                    {activeTopic.id === 'datums' && <DrfSection />}
                    {activeTopic.id === 'mmc' && <MmcSection />}
                    {activeTopic.id === 'lmc' && <LmcSection />}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};

export default GdtTheorySection;
