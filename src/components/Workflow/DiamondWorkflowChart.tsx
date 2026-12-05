import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { WorkflowStageData } from './IndustrialPipeline';
import { StageSceneAnimation } from './StageAnimations';
import { CheckIcon } from './WorkflowIcons';
import { JITTER_EASE } from '../Motion/MotionPrimitives';

interface DiamondWorkflowChartProps {
  stages: WorkflowStageData[];
  selectedStageId: number;
  exploredIds: number[];
  isJourneyPlaying: boolean;
  journeyCompleted: boolean;
  onSelectStage: (id: number) => void;
  onTriggerOutcome: () => void;
}

interface Point {
  x: number;
  y: number;
}

/**
 * Pure Diamond-Shaped Stage Card:
 * Outer rotated diamond frame with blue glowing border + inner counter-rotated
 * upright content containing stage number, compact visual, title, 1-2 line note, and Explore action.
 */
function DiamondStageNode({
  stage,
  isSelected,
  isCompleted,
  onClick,
  nodeRef,
}: {
  stage: WorkflowStageData;
  isSelected: boolean;
  isCompleted: boolean;
  onClick: () => void;
  nodeRef: (el: HTMLButtonElement | null) => void;
}) {
  const StageIcon = stage.icon;
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.button
      ref={nodeRef}
      type="button"
      onClick={onClick}
      aria-label={`Stage ${stage.numberStr}: ${stage.name} — Explore Stage`}
      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.88 }}
      whileInView={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay: Math.min((stage.id - 1) * 0.04, 0.28), ease: JITTER_EASE }}
      whileHover={shouldReduceMotion ? undefined : { scale: 1.05, y: -4 }}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
      className="relative group focus:outline-none z-10 flex items-center justify-center my-8"
    >
      {/* Active pulsing outer halo */}
      {isSelected && !shouldReduceMotion && (
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.45, 0.15, 0.45] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute w-52 h-52 sm:w-56 sm:h-56 rotate-45 rounded-3xl bg-[#36C5F0]/30 blur-md pointer-events-none"
        />
      )}

      {/* Rotated Diamond Card */}
      <div
        className={`w-52 h-52 sm:w-56 sm:h-56 rotate-45 rounded-3xl border-2 transition-all duration-300 flex items-center justify-center relative overflow-hidden ${
          isSelected
            ? 'bg-gradient-to-br from-white via-[#F0F7FF] to-[#E8F3FF] border-[#1677FF] shadow-[0_16px_36px_-8px_rgba(22,119,255,0.45)] ring-4 ring-[#36C5F0]/25'
            : isCompleted
            ? 'bg-gradient-to-br from-white to-emerald-50/70 border-emerald-400 shadow-[0_12px_28px_-10px_rgba(16,185,129,0.28)] group-hover:border-[#1677FF]'
            : 'bg-gradient-to-br from-white to-[#F0F7FF] border-[#36C5F0]/75 shadow-[0_12px_28px_-10px_rgba(22,119,255,0.24)] group-hover:border-[#1677FF] group-hover:shadow-[0_18px_36px_-8px_rgba(22,119,255,0.38)]'
        }`}
      >
        {/* Subtle inner gradient sheen */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#1677FF]/5 via-transparent to-[#36C5F0]/10" />

        {/* Upright Counter-Rotated Content */}
        <div className="-rotate-45 w-40 sm:w-44 flex flex-col items-center justify-center text-center px-2 gap-1.5">
          {/* 1. Stage Number & Icon */}
          <div className="flex items-center gap-1.5">
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-black tracking-wider ${
                isSelected
                  ? 'bg-[#1677FF] text-white'
                  : isCompleted
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : 'bg-[#E8F3FF] text-[#1677FF] border border-[#DCEBFA]'
              }`}
            >
              {isCompleted ? `✓ ${stage.numberStr}` : stage.numberStr}
            </span>
            <div
              className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                isSelected ? 'bg-[#1677FF] text-white' : 'bg-[#F0F7FF] text-[#1677FF]'
              }`}
            >
              <StageIcon className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* 2. Compact Engineering Visual */}
          <div className="w-28 h-14 rounded-lg overflow-hidden border border-[#DCEBFA] bg-white transition-transform duration-300 group-hover:scale-[1.04]">
            <StageSceneAnimation stageId={stage.id} compact={true} />
          </div>

          {/* 3. Stage Title */}
          <h3 className="text-[11px] sm:text-xs font-extrabold text-[#102A43] leading-tight line-clamp-1 group-hover:text-[#1677FF] transition-colors">
            {stage.name}
          </h3>

          {/* 4. Short 1-2 Line Descriptive Note */}
          <p className="text-[9.5px] sm:text-[10px] text-[#52677D] leading-tight line-clamp-2">
            {stage.shortDesc}
          </p>

          {/* 5. Explore Stage Action */}
          <span className="text-[9.5px] font-mono font-bold text-[#1677FF] flex items-center gap-0.5">
            <span>Explore Stage</span>
            <span className="transition-transform group-hover:translate-x-0.5">→</span>
          </span>
        </div>
      </div>
    </motion.button>
  );
}

export default function DiamondWorkflowChart({
  stages,
  selectedStageId,
  exploredIds,
  isJourneyPlaying,
  journeyCompleted,
  onSelectStage,
  onTriggerOutcome,
}: DiamondWorkflowChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const [points, setPoints] = useState<Record<number, Point>>({});
  const [svgSize, setSvgSize] = useState<{ w: number; h: number }>({ w: 1000, h: 700 });
  const shouldReduceMotion = useReducedMotion();

  // Serpentine order on desktop: Row 1 (1,2,3,4), Row 2 (8,7,6,5), Row 3 (9,10,11,12=Outcome)
  const row1 = stages.slice(0, 4);
  const row2Visual = [stages[7], stages[6], stages[5], stages[4]];
  const row3 = stages.slice(8, 11);

  const measurePositions = () => {
    const container = containerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const nextPoints: Record<number, Point> = {};

    for (let id = 1; id <= 12; id++) {
      const el = nodeRefs.current[id];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      nextPoints[id] = {
        x: r.left - cRect.left + r.width / 2,
        y: r.top - cRect.top + r.height / 2,
      };
    }

    setSvgSize({ w: cRect.width, h: cRect.height });
    setPoints(nextPoints);
  };

  useLayoutEffect(() => {
    measurePositions();
  }, [stages.length]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => measurePositions());
    ro.observe(container);
    window.addEventListener('resize', measurePositions);
    const t = window.setTimeout(measurePositions, 120);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measurePositions);
      window.clearTimeout(t);
    };
  }, []);

  // Build curved SVG cubic Bezier path between stage i and stage i+1
  const buildCurve = (p1: Point, p2: Point, idFrom: number) => {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    // Vertical row turn (4->5 or 8->9)
    if (Math.abs(dx) < 40 && dy > 40) {
      const bend = idFrom === 4 ? 70 : -70;
      return `M ${p1.x} ${p1.y} C ${p1.x + bend} ${p1.y + dy * 0.35}, ${p2.x + bend} ${p2.y - dy * 0.35}, ${p2.x} ${p2.y}`;
    }
    // Horizontal serpentine curve
    const ctrlOffset = Math.abs(dx) * 0.45;
    const dir = dx >= 0 ? 1 : -1;
    return `M ${p1.x} ${p1.y} C ${p1.x + dir * ctrlOffset} ${p1.y + dy * 0.15}, ${p2.x - dir * ctrlOffset} ${p2.y - dy * 0.15}, ${p2.x} ${p2.y}`;
  };

  return (
    <div
      ref={containerRef}
      className="relative bg-white rounded-3xl border border-[#DCEBFA] p-6 sm:p-10 shadow-sm overflow-hidden"
    >
      {/* Subtle blueprint dot background */}
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#1677FF 0.75px, transparent 0.75px)',
          backgroundSize: '26px 26px',
        }}
      />

      {/* Dynamic SVG Curved Connector Overlay (Aligned to exact diamond centers) */}
      <svg
        width={svgSize.w}
        height={svgSize.h}
        viewBox={`0 0 ${Math.max(svgSize.w, 1)} ${Math.max(svgSize.h, 1)}`}
        className="pointer-events-none absolute inset-0 z-0 overflow-visible"
      >
        <defs>
          <linearGradient id="diamondFlowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1677FF" />
            <stop offset="100%" stopColor="#36C5F0" />
          </linearGradient>
        </defs>

        {Array.from({ length: 11 }, (_, idx) => idx + 1).map((fromId) => {
          const p1 = points[fromId];
          const p2 = points[fromId + 1];
          if (!p1 || !p2) return null;

          const d = buildCurve(p1, p2, fromId);
          const isLit = journeyCompleted || fromId < selectedStageId || (isJourneyPlaying && selectedStageId === fromId);

          return (
            <g key={`${fromId}-${fromId + 1}`}>
              <path d={d} fill="none" stroke="#DCEBFA" strokeWidth="3" strokeLinecap="round" />
              <motion.path
                d={d}
                fill="none"
                stroke="url(#diamondFlowGrad)"
                strokeWidth={isLit ? 3.5 : 2.2}
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.7, delay: Math.min(fromId * 0.06, 0.45), ease: JITTER_EASE }}
                opacity={isLit ? 1 : 0.45}
              />
              {!shouldReduceMotion && (
                <circle r={isLit ? 4.5 : 3} fill={isLit ? '#1677FF' : '#36C5F0'} opacity={isLit ? 0.95 : 0.65}>
                  <animateMotion dur={`${1.8 + (fromId % 3) * 0.35}s`} repeatCount="indefinite" path={d} />
                </circle>
              )}
            </g>
          );
        })}
      </svg>

      {/* Desktop & Tablet Interconnected Diamond Infographic (3 Staggered Serpentine Rows) */}
      <div className="relative z-10 hidden md:flex flex-col gap-12 py-4">
        {/* ROW 1: 01 -> 02 -> 03 -> 04 */}
        <div className="grid grid-cols-4 gap-6 place-items-center">
          {row1.map((stage, i) => (
            <div key={stage.id} className={i % 2 === 1 ? 'translate-y-6' : ''}>
              <DiamondStageNode
                stage={stage}
                isSelected={!journeyCompleted && selectedStageId === stage.id}
                isCompleted={journeyCompleted || exploredIds.includes(stage.id)}
                onClick={() => onSelectStage(stage.id)}
                nodeRef={(el) => {
                  nodeRefs.current[stage.id] = el;
                }}
              />
            </div>
          ))}
        </div>

        {/* ROW 2: 08 <- 07 <- 06 <- 05 */}
        <div className="grid grid-cols-4 gap-6 place-items-center">
          {row2Visual.map((stage, i) => (
            <div key={stage.id} className={i % 2 === 0 ? 'translate-y-6' : ''}>
              <DiamondStageNode
                stage={stage}
                isSelected={!journeyCompleted && selectedStageId === stage.id}
                isCompleted={journeyCompleted || exploredIds.includes(stage.id)}
                onClick={() => onSelectStage(stage.id)}
                nodeRef={(el) => {
                  nodeRefs.current[stage.id] = el;
                }}
              />
            </div>
          ))}
        </div>

        {/* ROW 3: 09 -> 10 -> 11 -> Production Release Diamond */}
        <div className="grid grid-cols-4 gap-6 place-items-center">
          {row3.map((stage, i) => (
            <div key={stage.id} className={i % 2 === 1 ? 'translate-y-6' : ''}>
              <DiamondStageNode
                stage={stage}
                isSelected={!journeyCompleted && selectedStageId === stage.id}
                isCompleted={journeyCompleted || exploredIds.includes(stage.id)}
                onClick={() => onSelectStage(stage.id)}
                nodeRef={(el) => {
                  nodeRefs.current[stage.id] = el;
                }}
              />
            </div>
          ))}

          {/* Outcome Diamond Node (ID 12) */}
          <div className="translate-y-6">
            <motion.button
              ref={(el) => {
                nodeRefs.current[12] = el;
              }}
              type="button"
              onClick={onTriggerOutcome}
              whileHover={shouldReduceMotion ? undefined : { scale: 1.07, y: -4 }}
              className="relative group focus:outline-none z-10 flex items-center justify-center my-4"
            >
              <div
                className={`w-36 h-36 sm:w-40 sm:h-40 rotate-45 rounded-2xl border-2 flex items-center justify-center transition-all duration-300 ${
                  journeyCompleted
                    ? 'bg-emerald-50 border-emerald-500 shadow-[0_14px_34px_-8px_rgba(16,185,129,0.4)] ring-4 ring-emerald-400/25'
                    : 'bg-gradient-to-br from-[#F0F7FF] to-[#E8F3FF] border-dashed border-[#1677FF] shadow-[0_10px_26px_-10px_rgba(22,119,255,0.22)]'
                }`}
              >
                <div className="-rotate-45 w-32 flex flex-col items-center justify-center text-center gap-1.5 px-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      journeyCompleted ? 'bg-emerald-500 text-white' : 'bg-[#1677FF] text-white'
                    }`}
                  >
                    <CheckIcon className="w-4 h-4" />
                  </div>
                  <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#1677FF]">
                    OUTCOME
                  </span>
                  <span className="text-[11px] font-extrabold text-[#102A43] leading-tight">
                    Production Release
                  </span>
                </div>
              </div>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Mobile Vertical Connected Diamond Timeline (< 768px) */}
      <div className="relative z-10 flex md:hidden flex-col items-center gap-6 py-2">
        {stages.map((stage, idx) => (
          <div key={stage.id} className="flex flex-col items-center">
            <DiamondStageNode
              stage={stage}
              isSelected={!journeyCompleted && selectedStageId === stage.id}
              isCompleted={journeyCompleted || exploredIds.includes(stage.id)}
              onClick={() => onSelectStage(stage.id)}
              nodeRef={() => {}}
            />
            {idx < stages.length - 1 && (
              <div className="w-0.5 h-8 bg-gradient-to-b from-[#1677FF] to-[#36C5F0] rounded-full mt-2" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
