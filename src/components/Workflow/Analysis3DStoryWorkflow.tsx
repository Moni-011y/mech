import { motion, useReducedMotion } from 'framer-motion';
import type { AnalysisStageData } from './EngineeringAnalysisWorkflow';
import { JITTER_EASE } from '../Motion/MotionPrimitives';
import { ArrowRightIcon } from './WorkflowIcons';

interface Analysis3DStoryWorkflowProps {
  stages: AnalysisStageData[];
  selectedStageId: number;
  exploredIds: number[];
  isModalOpen: boolean;
  onSelectStage: (id: number) => void;
}

/**
 * Miniature 3D-shaded cartoon engineer character + workstation scene,
 * uniquely tailored to each of the 8 Engineering Analysis stages.
 */
function Stage3DCharacterScene({ stageId }: { stageId: number }) {
  const shouldReduceMotion = useReducedMotion();

  // Shared 3D-shaded cute engineer head & torso helper
  const renderEngineer = (
    pose: 'inspect' | 'hold' | 'point' | 'clamp' | 'operate' | 'type' | 'analyze' | 'celebrate',
    shirtColor = '#1677FF',
    accentColor = '#36C5F0'
  ) => (
    <g>
      {/* Soft ground shadow */}
      <ellipse cx="46" cy="108" rx="24" ry="5" fill="#102A43" opacity="0.14" />

      {/* Legs */}
      <rect x="37" y="82" width="7" height="22" rx="3.5" fill="#1E3A5F" />
      <rect x="48" y="82" width="7" height="22" rx="3.5" fill="#1E3A5F" />
      {/* Shoes */}
      <ellipse cx="40.5" cy="105" rx="5.5" ry="3" fill="#102A43" />
      <ellipse cx="51.5" cy="105" rx="5.5" ry="3" fill="#102A43" />

      {/* Torso with 3D gradient feel */}
      <rect x="33" y="52" width="26" height="33" rx="10" fill={shirtColor} />
      <rect x="36" y="54" width="10" height="26" rx="5" fill="white" opacity="0.14" />

      {/* Animated Arm(s) based on pose */}
      <motion.g
        animate={
          shouldReduceMotion
            ? undefined
            : pose === 'type'
            ? { y: [0, -1.8, 0] }
            : pose === 'point' || pose === 'analyze'
            ? { rotate: [0, -4, 0] }
            : { y: [0, -1.2, 0] }
        }
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '55px 60px' }}
      >
        {/* Right arm reaching toward prop */}
        <path
          d={
            pose === 'celebrate'
              ? 'M 56 58 Q 68 48 72 38'
              : pose === 'point' || pose === 'analyze'
              ? 'M 56 58 Q 68 56 76 50'
              : 'M 56 58 Q 66 64 72 62'
          }
          stroke={shirtColor}
          strokeWidth="6.5"
          strokeLinecap="round"
          fill="none"
        />
        <circle
          cx={pose === 'celebrate' ? 72 : pose === 'point' || pose === 'analyze' ? 76 : 72}
          cy={pose === 'celebrate' ? 38 : pose === 'point' || pose === 'analyze' ? 50 : 62}
          r="3.8"
          fill="#FCD5B5"
        />
      </motion.g>

      {/* Head with 3D spherical shading */}
      <motion.g
        animate={shouldReduceMotion ? undefined : { y: [0, -1.2, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <circle cx="46" cy="34" r="15" fill="#FCD5B5" />
        {/* Hair / Helmet */}
        <path
          d="M 31 32 C 31 20, 61 20, 61 32 C 57 27, 35 27, 31 32 Z"
          fill="#102A43"
        />
        {/* Hardhat / Visor accent */}
        <path
          d="M 30 29 C 32 16, 60 16, 62 29 Z"
          fill={accentColor}
          opacity="0.9"
        />
        <rect x="29" y="27" width="34" height="3.5" rx="1.75" fill="#FFFFFF" opacity="0.85" />
        {/* Eyes & Smile */}
        <circle cx="41" cy="36" r="1.8" fill="#102A43" />
        <circle cx="51" cy="36" r="1.8" fill="#102A43" />
        <path d="M 42 41 Q 46 44 50 41" stroke="#102A43" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      </motion.g>
    </g>
  );

  return (
    <svg viewBox="0 0 150 118" className="w-36 h-28 sm:w-40 sm:h-32 shrink-0 select-none overflow-visible">
      <defs>
        <linearGradient id={`deskGrad-${stageId}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DCEBFA" />
        </linearGradient>
        <linearGradient id={`screenGrad-${stageId}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0F2942" />
          <stop offset="100%" stopColor="#1677FF" />
        </linearGradient>
      </defs>

      {/* Stage-specific 3D miniature workstation & prop */}
      {stageId === 1 && (
        <>
          {renderEngineer('inspect', '#1677FF', '#36C5F0')}
          {/* CAD Monitor */}
          <rect x="78" y="42" width="56" height="38" rx="6" fill={`url(#screenGrad-${stageId})`} stroke="#36C5F0" strokeWidth="1.5" />
          <polygon points="94,68 106,50 120,68" fill="none" stroke="#36C5F0" strokeWidth="1.8" />
          <rect x="102" y="80" width="8" height="10" fill="#94A3B8" />
          <rect x="74" y="90" width="64" height="8" rx="3" fill={`url(#deskGrad-${stageId})`} stroke="#BFD9F5" />
        </>
      )}

      {stageId === 2 && (
        <>
          {renderEngineer('hold', '#0E5FD8', '#36C5F0')}
          {/* Material Specimen Cube & Property Console */}
          <rect x="80" y="50" width="52" height="34" rx="6" fill={`url(#screenGrad-${stageId})`} stroke="#36C5F0" strokeWidth="1.5" />
          <text x="87" y="64" fill="#36C5F0" fontSize="8" fontFamily="monospace" fontWeight="bold">E = 210 GPa</text>
          <text x="87" y="75" fill="#E0F2FE" fontSize="7" fontFamily="monospace">ν = 0.30</text>
          <polygon points="76,90 88,82 100,90 88,98" fill="#36C5F0" stroke="#1677FF" strokeWidth="1" />
        </>
      )}

      {stageId === 3 && (
        <>
          {renderEngineer('point', '#1677FF', '#38BDF8')}
          {/* 3D Meshed Cube on Screen */}
          <rect x="78" y="40" width="58" height="40" rx="6" fill={`url(#screenGrad-${stageId})`} stroke="#36C5F0" strokeWidth="1.5" />
          <rect x="92" y="48" width="28" height="24" fill="none" stroke="#36C5F0" strokeWidth="1.2" />
          <line x1="92" y1="60" x2="120" y2="60" stroke="#36C5F0" strokeWidth="1" />
          <line x1="106" y1="48" x2="106" y2="72" stroke="#36C5F0" strokeWidth="1" />
          <line x1="92" y1="48" x2="120" y2="72" stroke="#7DD3FC" strokeWidth="0.9" />
          <rect x="74" y="88" width="64" height="8" rx="3" fill={`url(#deskGrad-${stageId})`} stroke="#BFD9F5" />
        </>
      )}

      {stageId === 4 && (
        <>
          {renderEngineer('clamp', '#0284C7', '#36C5F0')}
          {/* Kinematic Clamp & Fixed Support */}
          <rect x="76" y="78" width="60" height="14" rx="4" fill={`url(#deskGrad-${stageId})`} stroke="#1677FF" strokeWidth="1.5" />
          <rect x="86" y="56" width="16" height="22" rx="3" fill="#1677FF" />
          <rect x="110" y="56" width="16" height="22" rx="3" fill="#36C5F0" />
          <text x="83" y="50" fill="#1677FF" fontSize="8" fontFamily="monospace" fontWeight="bold">DOF = 0</text>
        </>
      )}

      {stageId === 5 && (
        <>
          {renderEngineer('operate', '#1677FF', '#F59E0B')}
          {/* Load Application Arrows on Beam */}
          <rect x="76" y="76" width="60" height="10" rx="3" fill="#1E3A5F" />
          <motion.g
            animate={shouldReduceMotion ? undefined : { y: [0, 3, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <line x1="94" y1="42" x2="94" y2="68" stroke="#F43F5E" strokeWidth="3" strokeLinecap="round" />
            <polygon points="89,64 94,73 99,64" fill="#F43F5E" />
            <line x1="118" y1="42" x2="118" y2="68" stroke="#F43F5E" strokeWidth="3" strokeLinecap="round" />
            <polygon points="113,64 118,73 123,64" fill="#F43F5E" />
          </motion.g>
        </>
      )}

      {stageId === 6 && (
        <>
          {renderEngineer('type', '#0F4C81', '#36C5F0')}
          {/* Solver Compute Terminal */}
          <rect x="76" y="40" width="60" height="40" rx="6" fill={`url(#screenGrad-${stageId})`} stroke="#36C5F0" strokeWidth="1.5" />
          <text x="84" y="54" fill="#36C5F0" fontSize="8" fontFamily="monospace" fontWeight="bold">[K]&#123;u&#125;=&#123;F&#125;</text>
          <rect x="84" y="62" width="44" height="5" rx="2.5" fill="#1E3A5F" />
          <motion.rect
            x="84"
            y="62"
            height="5"
            rx="2.5"
            fill="#36C5F0"
            animate={shouldReduceMotion ? { width: 34 } : { width: [10, 44, 10] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          />
          <rect x="74" y="88" width="64" height="8" rx="3" fill={`url(#deskGrad-${stageId})`} stroke="#BFD9F5" />
        </>
      )}

      {stageId === 7 && (
        <>
          {renderEngineer('analyze', '#1677FF', '#36C5F0')}
          {/* Stress Contour Screen */}
          <rect x="76" y="40" width="60" height="40" rx="6" fill={`url(#screenGrad-${stageId})`} stroke="#36C5F0" strokeWidth="1.5" />
          <defs>
            <linearGradient id="stressMap" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="50%" stopColor="#10B981" />
              <stop offset="80%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#EF4444" />
            </linearGradient>
          </defs>
          <rect x="84" y="50" width="44" height="18" rx="4" fill="url(#stressMap)" />
          <text x="84" y="75" fill="#E0F2FE" fontSize="7" fontFamily="monospace">von Mises</text>
          <rect x="74" y="88" width="64" height="8" rx="3" fill={`url(#deskGrad-${stageId})`} stroke="#BFD9F5" />
        </>
      )}

      {stageId === 8 && (
        <>
          {renderEngineer('celebrate', '#0E5FD8', '#10B981')}
          {/* Optimized Gear / Bracket + FoS Badge */}
          <motion.circle
            cx="106"
            cy="64"
            r="16"
            fill="none"
            stroke="#1677FF"
            strokeWidth="4"
            strokeDasharray="6 4"
            animate={shouldReduceMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
            style={{ transformOrigin: '106px 64px' }}
          />
          <circle cx="106" cy="64" r="7" fill="#36C5F0" />
          <rect x="82" y="86" width="52" height="14" rx="7" fill="#ECFDF5" stroke="#10B981" strokeWidth="1.2" />
          <text x="108" y="96" fill="#059669" fontSize="8" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
            FoS ≥ 2.0
          </text>
        </>
      )}
    </svg>
  );
}

/**
 * Winding SVG road/pipeline connector between stages with animated dotted line & glowing particle.
 */
function WindingRoadConnector({ fromLeftToRight }: { fromLeftToRight: boolean }) {
  const shouldReduceMotion = useReducedMotion();
  const pathD = fromLeftToRight
    ? 'M 180 0 C 180 42, 420 20, 420 64'
    : 'M 420 0 C 420 42, 180 20, 180 64';

  return (
    <div className="hidden lg:block w-full h-16 relative pointer-events-none select-none">
      <svg className="w-full h-full overflow-visible" viewBox="0 0 600 64" preserveAspectRatio="none">
        <defs>
          <linearGradient id="roadGlowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1677FF" />
            <stop offset="100%" stopColor="#36C5F0" />
          </linearGradient>
        </defs>
        {/* Outer road bed */}
        <path d={pathD} fill="none" stroke="#DCEBFA" strokeWidth="14" strokeLinecap="round" />
        {/* Inner glowing pipeline */}
        <path d={pathD} fill="none" stroke="url(#roadGlowGrad)" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
        {/* Animated dotted direction line */}
        <motion.path
          d={pathD}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeDasharray="6 8"
          strokeLinecap="round"
          animate={shouldReduceMotion ? undefined : { strokeDashoffset: [0, -28] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
        />
        {/* Moving glowing particle */}
        {!shouldReduceMotion && (
          <circle r="4.5" fill="#36C5F0">
            <animateMotion dur="2.2s" repeatCount="indefinite" path={pathD} />
          </circle>
        )}
      </svg>
    </div>
  );
}

export default function Analysis3DStoryWorkflow({
  stages,
  selectedStageId,
  exploredIds,
  isModalOpen,
  onSelectStage,
}: Analysis3DStoryWorkflowProps) {
  return (
    <section className="relative rounded-3xl border border-[#DCEBFA] bg-gradient-to-b from-[#F0F7FF] via-white to-[#F0F7FF] p-5 sm:p-8 shadow-sm overflow-hidden space-y-6">
      {/* Subtle 3D blueprint floor grid */}
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, #DCEBFA 1px, transparent 1px), linear-gradient(to bottom, #DCEBFA 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Section Header */}
      <div className="relative z-10 text-center space-y-2 max-w-2xl mx-auto">
        <span className="inline-block text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#1677FF]">
          3D STORYTELLING ENGINEERING JOURNEY
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-[#102A43] font-tech tracking-tight">
          Interactive 8-Stage Analysis Pipeline
        </h2>
        <p className="text-xs sm:text-sm text-[#52677D]">
          Follow our miniature engineering team along the winding simulation road. Click any stage to inspect its full technical workflow.
        </p>
      </div>

      {/* Winding Path of 3D Character Stations */}
      <div className="relative z-10 space-y-3 lg:space-y-0">
        {stages.map((stage, idx) => {
          const isLeft = idx % 2 === 0;
          const isLast = idx === stages.length - 1;
          const isSelected = isModalOpen && selectedStageId === stage.id;
          const isExplored = exploredIds.includes(stage.id);

          return (
            <div key={stage.id}>
              <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-4">
                {/* 3D Character + Stage Station */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.25), ease: JITTER_EASE }}
                  whileHover={{ y: -4 }}
                  onClick={() => onSelectStage(stage.id)}
                  className={`lg:col-span-6 ${
                    isLeft ? 'lg:col-start-1' : 'lg:col-start-7'
                  } group cursor-pointer relative rounded-3xl border bg-white/95 backdrop-blur-sm p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4 transition-all duration-300 ${
                    isSelected
                      ? 'border-[#1677FF] ring-2 ring-[#1677FF]/25 shadow-[0_16px_40px_rgba(22,119,255,0.2)]'
                      : 'border-[#DCEBFA] hover:border-[#1677FF]/60 shadow-[0_8px_24px_rgba(16,42,67,0.06)] hover:shadow-[0_14px_34px_rgba(22,119,255,0.14)]'
                  }`}
                >
                  {/* Circular Stage Marker */}
                  <div className="absolute -top-3 -left-2 sm:left-4 w-9 h-9 rounded-full bg-gradient-to-br from-[#1677FF] to-[#36C5F0] text-white font-mono font-bold text-xs flex items-center justify-center shadow-md ring-4 ring-[#F0F7FF]">
                    {stage.numberStr}
                  </div>

                  {/* 3D Character & Miniature Workstation */}
                  <div className="rounded-2xl bg-[#F0F7FF]/80 border border-[#DCEBFA] p-2 flex items-center justify-center">
                    <Stage3DCharacterScene stageId={stage.id} />
                  </div>

                  {/* Stage Info & Explore Action */}
                  <div className="flex-1 text-center sm:text-left space-y-1.5">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#1677FF]">
                        {stage.category}
                      </span>
                      {isExplored && (
                        <span className="text-[10px] font-mono font-semibold text-emerald-600">
                          ✓ Explored
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-extrabold text-[#102A43] group-hover:text-[#1677FF] transition-colors">
                      {stage.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#52677D] leading-relaxed line-clamp-2">
                      {stage.shortDesc}
                    </p>
                    <div className="pt-1">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1677FF] group-hover:translate-x-0.5 transition-transform">
                        Explore Stage
                        <ArrowRightIcon className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </motion.div>

                {/* Opposite-side Milestone Callout on Desktop */}
                <div
                  className={`hidden lg:flex lg:col-span-5 flex-col justify-center px-6 ${
                    isLeft ? 'lg:col-start-8 text-left' : 'lg:col-start-1 lg:row-start-1 text-right'
                  }`}
                >
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#36C5F0]">
                    Stage {stage.numberStr} Deliverable
                  </span>
                  <p className="text-sm font-bold text-[#102A43] mt-1">{stage.deliverable}</p>
                  <p className="text-xs font-mono text-[#52677D] mt-1">{stage.toolsAndStandards}</p>
                </div>
              </div>

              {!isLast && <WindingRoadConnector fromLeftToRight={isLeft} />}

              {!isLast && (
                <div className="flex lg:hidden justify-center py-1">
                  <div className="w-1 h-7 bg-gradient-to-b from-[#1677FF] to-[#36C5F0] rounded-full" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
