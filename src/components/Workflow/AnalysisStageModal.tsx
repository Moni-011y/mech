import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CloseIcon, ArrowLeftIcon, ArrowRightIcon } from './WorkflowIcons';
import type { AnalysisStageData } from './EngineeringAnalysisWorkflow';
import { JITTER_EASE } from '../Motion/MotionPrimitives';

interface AnalysisStageModalProps {
  stage: AnalysisStageData;
  stages: AnalysisStageData[];
  isOpen: boolean;
  onClose: () => void;
  onSelectStage: (id: number) => void;
}

export default function AnalysisStageModal({
  stage,
  stages,
  isOpen,
  onClose,
  onSelectStage,
}: AnalysisStageModalProps) {
  // Lock background page scroll while modal is open and restore on close
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const currentIdx = stages.findIndex((s) => s.id === stage.id);
  const prevStage = currentIdx > 0 ? stages[currentIdx - 1] : null;
  const nextStage = currentIdx < stages.length - 1 ? stages[currentIdx + 1] : null;
  const StageIcon = stage.icon;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-[#102A43]/55 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="analysis-stage-modal-title"
            className="relative w-full max-w-3xl max-h-[85dvh] flex flex-col rounded-3xl bg-white border border-[#DCEBFA] shadow-[0_24px_60px_rgba(16,42,67,0.28)] overflow-hidden"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25, ease: JITTER_EASE }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 px-6 py-5 bg-gradient-to-r from-[#F0F7FF] via-white to-[#F0F7FF] border-b border-[#DCEBFA] shrink-0">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1677FF] to-[#36C5F0] text-white flex items-center justify-center shrink-0 shadow-md shadow-[#1677FF]/25">
                  <StageIcon className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#1677FF]">
                      Stage {stage.numberStr} of {String(stages.length).padStart(2, '0')}
                    </span>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#E8F3FF] text-[#1677FF] border border-[#DCEBFA]">
                      {stage.category}
                    </span>
                  </div>
                  <h3
                    id="analysis-stage-modal-title"
                    className="text-xl sm:text-2xl font-extrabold text-[#102A43] tracking-tight mt-0.5"
                  >
                    {stage.numberStr}. {stage.name}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close stage details"
                className="p-2 rounded-xl bg-white hover:bg-[#E8F3FF] text-[#52677D] hover:text-[#102A43] border border-[#DCEBFA] transition shrink-0"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Modal Content */}
            <div
              className="flex-1 overflow-y-auto px-6 py-5 space-y-6 text-[#102A43]"
              style={{ overscrollBehavior: 'contain' }}
            >
              {/* Full Description */}
              <div className="space-y-2">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1677FF]">
                  Stage Overview
                </h4>
                <p className="text-base sm:text-[17px] text-[#334E68] leading-relaxed">
                  {stage.desc}
                </p>
              </div>

              {/* Key Engineering Points */}
              <div className="rounded-2xl bg-[#F0F7FF] border border-[#DCEBFA] p-5 space-y-3">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1677FF]">
                  Key Engineering Activities
                </h4>
                <ul className="space-y-2.5">
                  {stage.keyPoints.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm sm:text-[15px] text-[#102A43] leading-relaxed">
                      <span className="w-5 h-5 rounded-full bg-[#1677FF] text-white text-[11px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Tools & Deliverable */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[#DCEBFA] bg-white p-4 space-y-1.5">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#52677D]">
                    Tools &amp; Standards
                  </span>
                  <p className="text-sm sm:text-[15px] font-semibold text-[#102A43] leading-snug">
                    {stage.toolsAndStandards}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#DCEBFA] bg-white p-4 space-y-1.5">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#52677D]">
                    Stage Deliverable
                  </span>
                  <p className="text-sm sm:text-[15px] font-semibold text-[#1677FF] leading-snug">
                    {stage.deliverable}
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between gap-3 px-6 py-4 bg-[#F8FBFF] border-t border-[#DCEBFA] shrink-0">
              <button
                type="button"
                disabled={!prevStage}
                onClick={() => prevStage && onSelectStage(prevStage.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-[#DCEBFA] bg-white text-[#102A43] hover:bg-[#E8F3FF] disabled:opacity-40 disabled:pointer-events-none transition"
              >
                <ArrowLeftIcon className="w-3.5 h-3.5 text-[#1677FF]" />
                <span>{prevStage ? `Stage ${prevStage.numberStr}` : 'Previous'}</span>
              </button>

              <span className="text-xs font-mono text-[#52677D]">
                {stage.numberStr} / {String(stages.length).padStart(2, '0')}
              </span>

              <button
                type="button"
                disabled={!nextStage}
                onClick={() => nextStage && onSelectStage(nextStage.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#1677FF] text-white hover:bg-[#0E5FD8] disabled:opacity-40 disabled:pointer-events-none transition"
              >
                <span>{nextStage ? `Stage ${nextStage.numberStr}` : 'Next'}</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
