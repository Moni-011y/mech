import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import type { DraftingStageData } from './DraftingPipeline';
import { DraftingStageAnimation } from './DraftingStageAnimations';
import { JITTER_EASE } from '../Motion/MotionPrimitives';
import { ArrowLeftIcon, ArrowRightIcon } from './WorkflowIcons';

interface DraftingStageModalProps {
  stage: DraftingStageData | null;
  isOpen: boolean;
  standard: 'ISO' | 'ASME';
  onClose: () => void;
  onSelectStage: (stageId: number) => void;
}

export default function DraftingStageModal({
  stage,
  isOpen,
  standard,
  onClose,
  onSelectStage,
}: DraftingStageModalProps) {
  const shouldReduceMotion = useReducedMotion();

  // Lock both <html> and <body> scrolling while modal is open & handle Escape key
  useEffect(() => {
    if (!isOpen) return;

    const scrollY = window.scrollY;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
      window.removeEventListener('keydown', handleKeyDown);
      window.scrollTo(0, scrollY);
    };
  }, [isOpen, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && stage && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.01 : 0.22 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="drafting-modal-title"
          className="fixed inset-0 z-50 h-dvh w-screen flex items-center justify-center p-4 sm:p-6 bg-[#102A43]/45 backdrop-blur-sm overscroll-contain"
        >
          {/* Backdrop overlay (click outside to close) */}
          <div className="absolute inset-0" onClick={onClose} />

          {/* Centered Glassmorphism Light-Blue Modal (85dvh max-height) */}
          <motion.div
            key={stage.id}
            initial={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.94, y: 14 }
            }
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94, y: 10 }
            }
            transition={{ duration: 0.26, ease: JITTER_EASE }}
            className="relative z-10 w-full max-w-4xl max-h-[85dvh] flex flex-col rounded-3xl bg-white/95 backdrop-blur-xl border border-[#DCEBFA] shadow-[0_25px_60px_-15px_rgba(22,119,255,0.28)] overflow-hidden"
          >
            {/* Top-edge subtle cyan highlight */}
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#36C5F0] to-transparent z-30" />

            {/* Sticky Modal Header with Prominent Title & Close (X) Button */}
            <div className="shrink-0 bg-white/95 backdrop-blur-md border-b border-[#DCEBFA] px-5 sm:px-8 py-4 sm:py-5 flex items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#1677FF] text-white text-xs font-mono font-bold shadow-xs">
                    STAGE {String(stage.id).padStart(2, '0')} OF 10
                  </span>
                  <span className="text-xs font-mono text-[#52677D] font-semibold">
                    {standard} Standard
                  </span>
                </div>
                <h2
                  id="drafting-modal-title"
                  className="text-[22px] sm:text-[26px] lg:text-[30px] font-extrabold text-[#102A43] font-tech leading-tight tracking-tight"
                >
                  {stage.name}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close stage explanation modal"
                className="w-10 h-10 rounded-xl bg-[#F0F7FF] hover:bg-[#E8F3FF] border border-[#DCEBFA] hover:border-[#36C5F0] text-[#102A43] flex items-center justify-center text-base font-bold shrink-0 transition shadow-xs"
              >
                ✕
              </button>
            </div>

            {/* Scrollable Modal Content (Isolated with overscroll-contain) */}
            <div className="p-5 sm:p-8 overflow-y-auto overscroll-contain space-y-6 flex-1">
              {/* Stage Visual Illustration */}
              <DraftingStageAnimation stageId={stage.id} />

              {/* Detailed Step-by-Step Explanation */}
              <section className="p-5 sm:p-6 rounded-2xl bg-[#F0F7FF] border border-[#DCEBFA] space-y-4">
                <h3 className="text-[20px] sm:text-[22px] lg:text-[24px] font-bold text-[#102A43] tracking-tight">
                  Step-by-Step Explanation
                </h3>
                <p className="text-[16px] sm:text-[17px] text-[#1E293B] font-normal leading-[1.7]">
                  {stage.desc}
                </p>
                <ul className="space-y-3 pt-1 text-[16px] sm:text-[17px] text-[#334155] leading-[1.7]">
                  {stage.detailedSteps.map((stepText, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="font-mono font-bold text-[#1677FF] shrink-0 mt-0.5">
                        {idx + 1}.
                      </span>
                      <span>{stepText}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Learning Objectives */}
              <section className="p-5 sm:p-6 rounded-2xl bg-white border border-[#DCEBFA] space-y-4">
                <h3 className="text-[20px] sm:text-[22px] lg:text-[24px] font-bold text-[#102A43] tracking-tight">
                  Key Learning Objectives
                </h3>
                <ul className="space-y-3 text-[16px] sm:text-[17px] text-[#1E293B] leading-[1.7]">
                  {stage.learningObjectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="text-[#1677FF] font-bold shrink-0 mt-0.5">✓</span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Technical Information Grid */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-[#F0F7FF]/80 border border-[#DCEBFA] space-y-2.5">
                  <h3 className="text-[19px] sm:text-[21px] font-bold text-[#102A43]">
                    Practical Engineering Example
                  </h3>
                  <p className="text-[16px] text-[#334155] leading-[1.7]">
                    {stage.practicalExample}
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-[#F0F7FF]/80 border border-[#DCEBFA] space-y-2.5">
                  <h3 className="text-[19px] sm:text-[21px] font-bold text-[#102A43]">
                    CAD Commands &amp; Standards
                  </h3>
                  <p className="text-[15px] sm:text-[16px] text-[#102A43] font-mono font-semibold leading-[1.65]">
                    {stage.commandsAndSymbols}
                  </p>
                  <p className="text-[14px] sm:text-[15px] text-[#475569] leading-[1.6]">
                    {stage.standardsRef}
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-white border border-[#DCEBFA] space-y-2.5">
                  <h3 className="text-[19px] sm:text-[21px] font-bold text-[#102A43]">
                    Tools &amp; Software Used
                  </h3>
                  <p className="text-[16px] text-[#334155] font-medium leading-[1.7]">
                    {stage.toolsUsed}
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-2.5">
                  <h3 className="text-[19px] sm:text-[21px] font-bold text-emerald-900">
                    Key Takeaway
                  </h3>
                  <p className="text-[16px] text-emerald-950 font-medium leading-[1.7]">
                    {stage.keyTakeaway}
                  </p>
                </div>
              </section>
            </div>

            {/* Sticky Modal Footer: Previous / Next Stage */}
            <div className="shrink-0 border-t border-[#DCEBFA] bg-[#F0F7FF] px-5 sm:px-8 py-3.5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onSelectStage(stage.id > 1 ? stage.id - 1 : 10)}
                className="px-4 py-2 rounded-xl bg-white hover:bg-[#E8F3FF] text-[#102A43] border border-[#DCEBFA] text-xs sm:text-sm font-bold flex items-center gap-1.5 transition"
              >
                <ArrowLeftIcon className="w-3.5 h-3.5 text-[#1677FF]" />
                <span>Previous Stage</span>
              </button>

              <span className="text-xs font-mono text-[#52677D] hidden sm:inline">
                Stage {String(stage.id).padStart(2, '0')} of 10
              </span>

              <button
                type="button"
                onClick={() => onSelectStage(stage.id < 10 ? stage.id + 1 : 1)}
                className="px-4 py-2 rounded-xl bg-[#1677FF] hover:bg-[#1677FF]/90 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm transition"
              >
                <span>Next Stage</span>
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
