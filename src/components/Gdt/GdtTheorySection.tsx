import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import WhatIsGdtSection from './WhatIsGdtSection';
import AsmeY145Section from './AsmeY145Section';
import FcfSection from './FcfSection';
import DrfSection from './DrfSection';
import MmcSection from './MmcSection';
import LmcSection from './LmcSection';
import GearMechanismNav, { type GearTopic } from './GearMechanismNav';

type TheoryTabId = 'what-is-gdt' | 'asme-y145' | 'fcf' | 'datums' | 'mmc' | 'lmc';

const THEORY_TABS: (GearTopic & { id: TheoryTabId })[] = [
  { id: 'what-is-gdt', number: 1, label: 'What is GD&T?', icon: '📘' },
  { id: 'asme-y145', number: 2, label: 'ASME Y14.5 Standard', icon: '📐' },
  { id: 'fcf', number: 3, label: 'Feature Control Frame', icon: '🔲' },
  { id: 'datums', number: 4, label: 'Datum Reference Frame', icon: '📍' },
  { id: 'mmc', number: 5, label: 'MMC – Max Material Cond.', icon: 'Ⓜ️' },
  { id: 'lmc', number: 6, label: 'LMC – Least Material Cond.', icon: 'Ⓛ' },
];

export const GdtTheorySection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TheoryTabId>('what-is-gdt');

  return (
    <div className="w-full flex flex-col gap-8 font-mono text-slate-800">
      {/* ── INTERACTIVE MECHANICAL GEAR NAVIGATION ── */}
      <div className="bg-white border border-slate-200 rounded-2xl py-8 px-4 shadow-sm">
        <GearMechanismNav
          topics={THEORY_TABS}
          activeId={activeTab}
          onSelect={(id) => setActiveTab(id as TheoryTabId)}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, height: 0, y: -12 }}
          animate={{ opacity: 1, height: 'auto', y: 0 }}
          exit={{ opacity: 0, height: 0, y: -12 }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          style={{ overflow: 'hidden' }}
        >
          {activeTab === 'what-is-gdt' && <WhatIsGdtSection />}
          {activeTab === 'asme-y145' && <AsmeY145Section />}
          {activeTab === 'fcf' && <FcfSection />}
          {activeTab === 'datums' && <DrfSection />}
          {activeTab === 'mmc' && <MmcSection />}
          {activeTab === 'lmc' && <LmcSection />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default GdtTheorySection;
