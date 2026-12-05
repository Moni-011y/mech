import React, { useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useMotionTemplate,
  useReducedMotion,
} from 'framer-motion';
import { DraftingStageAnimation } from './DraftingStageAnimations';
import DraftingWorkflowVideoPlayer from './DraftingWorkflowVideoPlayer';
import DraftingStageModal from './DraftingStageModal';
import { JITTER_EASE, TextReveal } from '../Motion/MotionPrimitives';
import { ArrowLeftIcon } from './WorkflowIcons';

export interface DraftingStageData {
  id: number;
  name: string;
  desc: string;
  detailedSteps: string[];
  learningObjectives: string[];
  practicalExample: string;
  commandsAndSymbols: string;
  keyTakeaway: string;
  toolsUsed: string;
  standardsRef: string;
  videoTitle: string;
  videoSrc?: string;
}

export const DRAFTING_STAGES: DraftingStageData[] = [
  {
    id: 1,
    name: 'Drawing Requirement & Input Analysis',
    desc: 'Collect and review drafting requirements, reference drawings, engineering specifications, materials, and manufacturing constraints before starting CAD.',
    detailedSteps: [
      'Review reference sketches, legacy drawings, and 3D STEP/native CAD models.',
      'Confirm material grade, heat-treatment, and surface coating specifications.',
      'Identify critical functional dimensions, mating interfaces, and shop process limits.',
    ],
    learningObjectives: [
      'Translate design intent into drafting requirements',
      'Identify missing specifications before sheet creation',
      'Align drawing scope with CNC, casting, or sheet metal processes',
    ],
    practicalExample: 'Reviewing a drive-shaft brief specifying AISI 4140 steel, Ø45 H7 bearing seat, and induction-hardened journals.',
    commandsAndSymbols: 'STEP AP242 • Bill of Specs • Material & Process Checklist',
    keyTakeaway: 'Thorough input analysis prevents costly drawing rework after release.',
    toolsUsed: 'PLM Briefs, PDF Markup, CAD Model Tree',
    standardsRef: 'ISO 16792 / ASME Y14.41 (Digital Product Definition)',
    videoTitle: 'Drawing Requirements & Input Analysis',
  },
  {
    id: 2,
    name: 'Drawing Sheet Setup',
    desc: 'Select standard sheet sizes (A0–A4), configure borders, zoning grids, title blocks, units, scales, layers, and drafting line styles.',
    detailedSteps: [
      'Choose ISO (A0–A4) or ASME (A–E) sheet template based on part complexity.',
      'Configure drawing units (mm / inch), projection angle (1st vs 3rd Angle), and sheet scale.',
      'Set CAD layers and line weights for visible, hidden, center, and dimension lines.',
    ],
    learningObjectives: [
      'Configure standard ISO/ASME drawing templates',
      'Establish clean layer hierarchies and line-weight standards',
      'Set proper drawing scale and sheet zoning coordinates',
    ],
    practicalExample: 'Setting up an ISO A3 landscape template at 1:1 scale with 0.5 mm object lines and 0.25 mm dimension lines.',
    commandsAndSymbols: 'UNITS • LIMITS • LAYER • LTSCALE • ISO A0–A4',
    keyTakeaway: 'Consistent templates and layer discipline ensure every shop drawing reads clearly.',
    toolsUsed: 'AutoCAD, SolidWorks Drawing Templates, DraftSight',
    standardsRef: 'ISO 5457 (Drawing Sheets) • ISO 128-20 (Line Conventions)',
    videoTitle: 'Drawing Sheet Setup & CAD Configuration',
  },
  {
    id: 3,
    name: 'Geometry Creation & 2D Drafting',
    desc: 'Construct accurate 2D mechanical geometry progressively using core CAD drafting commands and geometric constraints.',
    detailedSteps: [
      'Establish datum centerlines and primary construction geometry.',
      'Draft profiles using LINE, CIRCLE, ARC, POLYGON, and OFFSET commands.',
      'Refine corners and intersections with TRIM, EXTEND, FILLET, and CHAMFER.',
    ],
    learningObjectives: [
      'Build fully constrained, accurate 2D CAD profiles',
      'Apply tangency, concentricity, and symmetry constraints',
      'Eliminate duplicate or overlapping sketch entities',
    ],
    practicalExample: 'Drafting a flanged bearing housing profile with R6 fillets, 2×45° chamfers, and concentric bolt circles.',
    commandsAndSymbols: 'LINE • CIRCLE • ARC • OFFSET • TRIM • FILLET • CHAMFER',
    keyTakeaway: 'Clean, closed, fully constrained 2D geometry is essential for downstream CAM and dimensioning.',
    toolsUsed: 'AutoCAD 2D, SolidWorks Sketcher, Creo Parametric',
    standardsRef: 'ISO 128-21 / ASME Y14.2 (Line Conventions & Lettering)',
    videoTitle: '2D CAD Geometry Creation Demonstration',
  },
  {
    id: 4,
    name: 'Orthographic Projection & View Creation',
    desc: 'Generate Front, Top, and Side orthographic views from the 3D model, apply 1st or 3rd angle projection, and add section or isometric views.',
    detailedSteps: [
      'Select the most characteristic orientation as the Front (Principal) view.',
      'Project aligned Top, Side, and Auxiliary views connected by projection geometry.',
      'Add Full, Half, or Offset Section views with 45° cross-hatching to expose internal bores.',
    ],
    learningObjectives: [
      'Differentiate First-Angle (ISO) and Third-Angle (ASME) projection',
      'Choose minimum required views without redundant projections',
      'Construct clear section cuts for internal cavities and keyways',
    ],
    practicalExample: 'Creating a 3-view orthographic drawing of a stepped gearbox cover with Section A-A through mounting bosses.',
    commandsAndSymbols: 'VIEWBASE • PROJVIEW • SECTION • 1st / 3rd Angle Symbol',
    keyTakeaway: 'Proper view selection communicates 3D geometry unambiguously in 2D.',
    toolsUsed: 'SolidWorks Drawing, Autodesk Inventor, AutoCAD Layout',
    standardsRef: 'ISO 128-30 / ASME Y14.3 (Multi-View & Section Views)',
    videoTitle: 'Orthographic Projection & View Creation Tutorial',
    videoSrc: '/gemini_generated_video_724876fb.mp4',
  },
  {
    id: 5,
    name: 'Dimensioning & Annotations',
    desc: 'Apply linear, angular, radius, diameter, centerline, and leader dimensions following clean placement rules for manufacturing.',
    detailedSteps: [
      'Place extension lines with clear gaps from part edges and consistent spacing.',
      'Add linear, diameter (Ø), radius (R), and angular dimensions without crossing lines.',
      'Insert centerlines, pitch circle markers, and leader callouts for chamfers and threads.',
    ],
    learningObjectives: [
      'Apply baseline, ordinate, and chain dimensioning appropriately',
      'Avoid over-dimensioning and ambiguous extension-line crossings',
      'Use standard thread, chamfer, and hole-depth callout symbols',
    ],
    practicalExample: 'Dimensioning a 4-bolt flange with PCD Ø110, 4× Ø11 THRU, and baseline datum distances.',
    commandsAndSymbols: 'DIMLINEAR • DIMDIA • DIMRAD • MLEADER • Ø • R • ⌴ • ↧',
    keyTakeaway: 'Dimension from functional datums so machinists never have to calculate missing values.',
    toolsUsed: 'SolidWorks Smart Dimension, AutoCAD Annotate',
    standardsRef: 'ASME Y14.5 / ISO 129-1 (Dimensioning Principles)',
    videoTitle: 'Engineering Dimensioning & Annotations Tutorial',
  },
  {
    id: 6,
    name: 'GD&T & Tolerance Application',
    desc: 'Define dimensional limits and Geometric Dimensioning & Tolerancing (GD&T) datums and Feature Control Frames for functional assembly.',
    detailedSteps: [
      'Establish Datum Reference Frame (Primary A, Secondary B, Tertiary C).',
      'Apply Feature Control Frames for Flatness, Perpendicularity, Position, and Concentricity.',
      'Specify bilateral/unilateral limits and ISO 286 fits (e.g. H7/g6) on mating features.',
    ],
    learningObjectives: [
      'Construct valid Feature Control Frames with modifiers (MMC/LMC)',
      'Select datums based on 3-2-1 assembly and inspection logic',
      'Visualize 3D tolerance zones controlled by geometric callouts',
    ],
    practicalExample: 'Applying True Position ⌖ Ø0.05 Ⓜ | A | B | C to precision dowel pin bores.',
    commandsAndSymbols: '⌖ Position • ⏥ Flatness • ⊥ Perpendicularity • ◎ Concentricity • Ⓜ MMC',
    keyTakeaway: 'GD&T maximizes allowable manufacturing tolerance while guaranteeing functional assembly.',
    toolsUsed: 'GD&T Advisor, SolidWorks DimXpert, Tolerance Stack-up Sheets',
    standardsRef: 'ASME Y14.5-2018 • ISO 1101 • ISO 286',
    videoTitle: 'GD&T & Tolerance Application Demonstration',
    videoSrc: '/gemini_generated_video_5aa5c5bd.mp4',
  },
  {
    id: 7,
    name: 'Title Block, BOM & Drawing Documentation',
    desc: 'Populate title block metadata, part numbering, material specs, exploded assembly balloons, and structured Bill of Materials tables.',
    detailedSteps: [
      'Fill Drawing Number, Part Name, Material, Finish, Scale, and Drawn/Checked fields.',
      'Place numbered item balloons connected cleanly to exploded assembly components.',
      'Generate and verify the BOM parts list with Part No., Description, Material, and Qty.',
    ],
    learningObjectives: [
      'Standardize drawing identification and metadata blocks',
      'Link 3D assembly components to structured BOM tables',
      'Write clear general manufacturing and edge-break notes',
    ],
    practicalExample: 'Completing an assembly sheet with 6 ballooned components, DIN hardware callouts, and an A3 title block.',
    commandsAndSymbols: 'BOM TABLE • BALLOON • TITLEBLOCK • ISO 7200 Metadata',
    keyTakeaway: 'Accurate title blocks and BOMs connect engineering drawings directly to procurement and ERP.',
    toolsUsed: 'SolidWorks BOM, AutoCAD Attributes, PLM/ERP Sync',
    standardsRef: 'ISO 7200 / ASME Y14.1 (Title Blocks) • ASME Y14.34 (Parts Lists)',
    videoTitle: 'Title Block & BOM Preparation Tutorial',
  },
  {
    id: 8,
    name: 'Drawing Standards & Quality Checking',
    desc: 'Inspect the completed drawing for missing dimensions, line-weight consistency, symbol accuracy, projection symbols, and standard compliance.',
    detailedSteps: [
      'Audit every feature for complete size and location dimensions without duplicates.',
      'Verify line weights, arrow styles, surface roughness symbols (Ra), and projection icon.',
      'Cross-check BOM quantities, material specs, and general tolerances (ISO 2768).',
    ],
    learningObjectives: [
      'Execute a structured peer-review drafting checklist',
      'Catch tolerance stack-up conflicts and illegible annotations',
      'Verify full compliance with ISO or ASME drafting standards',
    ],
    practicalExample: 'Running a pre-release QA check that catches a missing thread depth and corrects a 3rd-angle projection symbol.',
    commandsAndSymbols: 'QA Checklist • ISO 2768-mK • Ra 1.6 µm • Standards Audit',
    keyTakeaway: 'A 10-minute drawing check prevents scrapped parts and shop-floor delays.',
    toolsUsed: 'Design Checker, PDF Redline Markup, QA Sign-off Matrix',
    standardsRef: 'ISO 2768 (General Tolerances) • ISO 1302 (Surface Texture)',
    videoTitle: 'Drawing Quality Checking & Inspection Tutorial',
  },
  {
    id: 9,
    name: 'Drawing Revision & Change Management',
    desc: 'Manage engineering changes using revision clouds, revision triangles, ECO references, and updated revision history tables.',
    detailedSteps: [
      'Enclose modified drawing areas with standard revision clouds and delta triangles (Δ).',
      'Log the Engineering Change Order (ECO), date, author, and change summary in the revision table.',
      'Archive superseded revisions cleanly to prevent outdated prints on the shop floor.',
    ],
    learningObjectives: [
      'Track design iterations cleanly from Rev 0 to Rev A/B',
      'Use revision clouds and delta markers for instant visual traceability',
      'Maintain strict document control between engineering and manufacturing',
    ],
    practicalExample: 'Updating bore tolerance from ±0.05 to H7 under ECO-042 with a revision cloud and Rev A table entry.',
    commandsAndSymbols: 'REVCLOUD • Δ Revision Triangle • ECO Log • Rev History Table',
    keyTakeaway: 'Clear revision control ensures manufacturing always builds to the latest approved print.',
    toolsUsed: 'PDM/PLM Vault, AutoCAD Revcloud, ECO Change Workflow',
    standardsRef: 'ASME Y14.35 (Revision of Engineering Drawings) • ISO 11442',
    videoTitle: 'Drawing Revision & Change Management Tutorial',
  },
  {
    id: 10,
    name: 'Final Drawing Release & Documentation',
    desc: 'Approve, stamp, export (PDF, DWG, DXF), and distribute controlled manufacturing drawings for production and First Article Inspection.',
    detailedSteps: [
      'Obtain final engineering approval signatures and apply Released status stamp.',
      'Export controlled neutral deliverables: vector PDF, DWG, and laser/CNC DXF profiles.',
      'Distribute the drawing package to Production, Procurement, and Quality (FAI).',
    ],
    learningObjectives: [
      'Prepare multi-format manufacturing release packages (PDF/DWG/DXF)',
      'Support First Article Inspection (FAI) with ballooned check sheets',
      'Execute formal document release and shop-floor distribution',
    ],
    practicalExample: 'Releasing Rev A CNC-ready PDF + DXF profile pack with FAI inspection balloons to the machine shop.',
    commandsAndSymbols: 'EXPORT PDF/DWG/DXF • APPROVED STAMP • FAI Ballooning',
    keyTakeaway: 'Final release turns engineering intent into controlled, auditable manufacturing documentation.',
    toolsUsed: 'PDF/A Exporter, DXF Nesting, PLM Release Vault',
    standardsRef: 'ISO 9001 • AS9102 (First Article Inspection)',
    videoTitle: 'Final Drawing Release & Documentation Tutorial',
  },
];

interface DraftingPipelineProps {
  onBack?: () => void;
  initialStageId?: number;
}

/** React Bits Depth-Card inspired Drafting Stage Card */
function DraftingStageCard({
  stage,
  index,
  isSelected,
  isExplored,
  onSelect,
}: {
  stage: DraftingStageData;
  index: number;
  isSelected: boolean;
  isExplored: boolean;
  onSelect: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);

  const rotateX = useSpring(useTransform(tiltY, [-0.5, 0.5], [4, -4]), { stiffness: 260, damping: 22 });
  const rotateY = useSpring(useTransform(tiltX, [-0.5, 0.5], [-4, 4]), { stiffness: 260, damping: 22 });
  const spotlight = useMotionTemplate`radial-gradient(260px circle at ${mouseX}px ${mouseY}px, rgba(54, 197, 240, 0.16), rgba(22, 119, 255, 0.05) 45%, transparent 75%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || e.pointerType === 'touch' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    mouseX.set(px);
    mouseY.set(py);
    tiltX.set(px / rect.width - 0.5);
    tiltY.set(py / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    tiltX.set(0);
    tiltY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      onPointerMove={handlePointerMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handlePointerLeave}
      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 22, scale: 0.96, filter: 'blur(3px)' }}
      whileInView={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.04, 0.16), ease: JITTER_EASE }}
      whileHover={shouldReduceMotion ? undefined : { y: -4, scale: 1.015 }}
      style={
        shouldReduceMotion
          ? undefined
          : {
              rotateX,
              rotateY,
              transformPerspective: 950,
              boxShadow: isHovered
                ? '0 18px 36px -14px rgba(22, 119, 255, 0.24), 0 0 0 1px rgba(54, 197, 240, 0.45)'
                : isSelected
                ? '0 12px 28px -10px rgba(22, 119, 255, 0.2)'
                : '0 6px 20px -10px rgba(16, 42, 67, 0.08)',
            }
      }
      className={`relative rounded-2xl bg-white/95 backdrop-blur-xs border p-5 cursor-pointer transition-colors duration-200 overflow-hidden group focus:outline-none focus:ring-2 focus:ring-[#1677FF] ${
        isSelected
          ? 'border-[#1677FF] ring-2 ring-[#1677FF]/20'
          : isHovered
          ? 'border-[#36C5F0]'
          : 'border-[#DCEBFA]'
      }`}
    >
      <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#36C5F0]/60 to-transparent" />
      {!shouldReduceMotion && (
        <motion.div
          className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
          style={{ background: spotlight, opacity: isHovered ? 1 : 0 }}
        />
      )}

      <div className="relative z-10 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-black border ${
              isSelected
                ? 'bg-[#1677FF] text-white border-[#1677FF]'
                : isExplored
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-[#E8F3FF] text-[#1677FF] border-[#DCEBFA]'
            }`}
          >
            STAGE {String(stage.id).padStart(2, '0')}
          </span>
          <span className="text-[10px] font-mono text-[#52677D] font-semibold">
            {stage.videoSrc ? '🎥 Video Ready' : '📐 CAD Lesson'}
          </span>
        </div>

        <div>
          <h3 className="text-base font-extrabold text-[#102A43] group-hover:text-[#1677FF] transition-colors">
            {stage.name}
          </h3>
          <p className="text-xs text-[#52677D] leading-relaxed mt-1 line-clamp-2">
            {stage.desc}
          </p>
        </div>

        <div className="transition-transform duration-300 group-hover:scale-[1.015]">
          <DraftingStageAnimation stageId={stage.id} compact={true} />
        </div>

        <div className="pt-2 border-t border-[#DCEBFA]/70 flex items-center justify-between text-xs font-mono">
          <span className={`text-[10px] font-bold ${isExplored ? 'text-emerald-700' : 'text-[#52677D]'}`}>
            {isExplored ? '✓ Explored' : 'Click to Learn'}
          </span>
          <span className="font-bold text-[#1677FF] flex items-center gap-1">
            <span>Explore Stage</span>
            <span className="inline-block transition-transform duration-200 group-hover:translate-x-1.5">→</span>
          </span>
        </div>
      </div>
    </motion.div>
  );
}

/** Curved SVG Circuit Path Connecting Stages */
function DraftingCurvedConnector({ fromLeftToRight }: { fromLeftToRight: boolean }) {
  const shouldReduceMotion = useReducedMotion();
  const pathD = fromLeftToRight
    ? 'M 140 0 C 140 34, 460 26, 460 60'
    : 'M 460 0 C 460 34, 140 26, 140 60';

  return (
    <div className="hidden lg:flex justify-center w-full h-14 pointer-events-none select-none -my-1">
      <svg viewBox="0 0 600 60" className="w-full max-w-4xl h-full overflow-visible">
        <defs>
          <linearGradient id="draftCircuitGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1677FF" />
            <stop offset="100%" stopColor="#36C5F0" />
          </linearGradient>
        </defs>
        <path d={pathD} fill="none" stroke="#DCEBFA" strokeWidth="3" strokeLinecap="round" />
        <motion.path
          d={pathD}
          fill="none"
          stroke="url(#draftCircuitGrad)"
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.7, ease: JITTER_EASE }}
        />
        {!shouldReduceMotion && (
          <circle r="4" fill="#36C5F0">
            <animateMotion dur="2.3s" repeatCount="indefinite" path={pathD} />
          </circle>
        )}
        <circle cx={fromLeftToRight ? 140 : 460} cy="0" r="5" fill="#1677FF" />
        <circle cx={fromLeftToRight ? 460 : 140} cy="60" r="5" fill="#36C5F0" />
      </svg>
    </div>
  );
}

export default function DraftingPipeline({ onBack, initialStageId = 1 }: DraftingPipelineProps) {
  const [selectedStageId, setSelectedStageId] = useState<number>(initialStageId);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [exploredIds, setExploredIds] = useState<number[]>([]);
  const [standard, setStandard] = useState<'ISO' | 'ASME'>('ISO');

  const selectedStage =
    DRAFTING_STAGES.find((s) => s.id === selectedStageId) || DRAFTING_STAGES[0];
  const exploredPercent = Math.round((exploredIds.length / DRAFTING_STAGES.length) * 100);

  const openStageModal = (id: number) => {
    setSelectedStageId(id);
    setExploredIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-10 pb-8">
      {/* ── 1. ANIMATED ENGINEERING DRAFTING HERO ── */}
      <section className="relative rounded-3xl border border-[#DCEBFA] bg-gradient-to-br from-white via-[#F0F7FF] to-[#E8F3FF] p-6 sm:p-10 overflow-hidden shadow-sm">
        <div
          className="absolute inset-0 opacity-35 pointer-events-none animate-grid-drift"
          style={{
            backgroundImage:
              'linear-gradient(to right, #DCEBFA 1px, transparent 1px), linear-gradient(to bottom, #DCEBFA 1px, transparent 1px)',
            backgroundSize: '30px 30px',
          }}
        />

        {/* Floating CAD Wireframe & Dimension Symbols */}
        <svg
          className="hidden md:block absolute right-8 top-6 w-52 h-44 opacity-25 pointer-events-none"
          viewBox="0 0 220 180"
          fill="none"
        >
          <motion.rect
            x="30" y="40" width="130" height="80" stroke="#1677FF" strokeWidth="1.8"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: JITTER_EASE }}
          />
          <motion.circle
            cx="95" cy="80" r="24" stroke="#36C5F0" strokeWidth="1.8"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.0, delay: 0.2 }}
          />
          <text x="150" y="34" fill="#1677FF" fontSize="11" fontFamily="monospace" fontWeight="bold">Ø45.0 H7</text>
          <text x="150" y="138" fill="#36C5F0" fontSize="10" fontFamily="monospace" fontWeight="bold">⌖ 0.05 A</text>
        </svg>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white hover:bg-[#E8F3FF] text-[#102A43] text-xs font-bold border border-[#DCEBFA] transition"
                >
                  <ArrowLeftIcon className="w-3.5 h-3.5 text-[#1677FF]" />
                  <span>Workflow Overview</span>
                </button>
              )}
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#DCEBFA] text-[#1677FF] text-xs font-mono font-bold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-[#36C5F0] animate-pulse" />
                10 STAGES • CAD DRAFTING &amp; DOCUMENTATION
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#102A43] tracking-tight leading-tight font-tech">
              <TextReveal
                text="Engineering Drafting Workflow"
                highlightWords={['Drafting', 'Workflow']}
                highlightClassName="text-transparent bg-clip-text bg-gradient-to-r from-[#1677FF] to-[#36C5F0]"
                delay={0.05}
                stagger={0.07}
              />
            </h1>

            <p className="text-sm sm:text-base text-[#52677D] leading-relaxed">
              From initial drawing requirements to accurate, manufacturing-ready engineering documentation.
            </p>
          </div>

          {/* Standard Toggle (ISO vs ASME) */}
          <div className="inline-flex bg-white p-1 rounded-xl border border-[#DCEBFA] text-xs font-bold self-start lg:self-end shrink-0 shadow-xs">
            <button
              type="button"
              onClick={() => setStandard('ISO')}
              className={`px-3 py-1.5 rounded-lg transition ${
                standard === 'ISO' ? 'bg-[#1677FF] text-white' : 'text-[#52677D] hover:text-[#102A43]'
              }`}
            >
              ISO Standard
            </button>
            <button
              type="button"
              onClick={() => setStandard('ASME')}
              className={`px-3 py-1.5 rounded-lg transition ${
                standard === 'ASME' ? 'bg-[#1677FF] text-white' : 'text-[#52677D] hover:text-[#102A43]'
              }`}
            >
              ASME Standard
            </button>
          </div>
        </div>

        {/* Explored Progress Bar */}
        <div className="relative z-10 mt-6 pt-4 border-t border-[#DCEBFA] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className="text-[#52677D]">
              Active Lesson: <strong className="text-[#102A43]">Stage {String(selectedStage.id).padStart(2, '0')} — {selectedStage.name}</strong>
            </span>
            <span className="text-[#1677FF] font-bold">
              {exploredIds.length}/10 Stages Explored ({exploredPercent}%)
            </span>
          </div>
          <div className="w-full h-2 bg-white rounded-full overflow-hidden border border-[#DCEBFA] p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#1677FF] to-[#36C5F0] transition-all duration-500"
              style={{ width: `${exploredPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* ── 2. DEDICATED ENGINEERING DRAFTING VIDEO SECTION (SEPARATE & ALWAYS VISIBLE) ── */}
      <section className="bg-white rounded-3xl border border-[#DCEBFA] p-5 sm:p-7 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DCEBFA] pb-3">
          <div>
            <span className="text-[10px] font-mono font-bold text-[#1677FF] uppercase tracking-wider block">
              Real-World Process Simulation
            </span>
            <h2 className="text-lg sm:text-xl font-black text-[#102A43] font-tech">
              Engineering Drafting Workflow Video
            </h2>
          </div>
          <span className="text-xs font-mono text-[#52677D] bg-[#F0F7FF] px-3 py-1 rounded-full border border-[#DCEBFA] self-start sm:self-auto">
            Plays independently while exploring stages
          </span>
        </div>

        <DraftingWorkflowVideoPlayer
          stageName="Engineering Drafting Workflow"
          show3dToggle={false}
          className="aspect-video max-h-[460px] w-full rounded-2xl"
        />
      </section>

      {/* ── 3. CONNECTED ALTERNATING DRAFTING TIMELINE (10 STAGES) ── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-lg font-black text-[#102A43] font-tech">
            Complete 10-Stage Drafting Roadmap
          </h2>
          <span className="text-xs font-mono text-[#52677D]">Click Explore Stage on any card to open its popup</span>
        </div>

        <div className="space-y-2 lg:space-y-0">
          {DRAFTING_STAGES.map((stage, idx) => {
            const isLeft = idx % 2 === 0;
            const isLast = idx === DRAFTING_STAGES.length - 1;
            const isExplored = exploredIds.includes(stage.id);

            return (
              <React.Fragment key={stage.id}>
                <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-4">
                  <div className={`lg:col-span-5 ${isLeft ? 'lg:col-start-1' : 'lg:col-start-8'}`}>
                    <DraftingStageCard
                      stage={stage}
                      index={idx}
                      isSelected={isModalOpen && selectedStageId === stage.id}
                      isExplored={isExplored}
                      onSelect={() => openStageModal(stage.id)}
                    />
                  </div>

                  <div
                    className={`hidden lg:flex lg:col-span-5 flex-col justify-center px-6 ${
                      isLeft ? 'lg:col-start-8 text-left' : 'lg:col-start-1 lg:row-start-1 text-right'
                    }`}
                  >
                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#36C5F0]">
                      Stage {String(stage.id).padStart(2, '0')} Reference
                    </span>
                    <p className="text-sm font-bold text-[#102A43] mt-1">{stage.standardsRef}</p>
                    <p className="text-xs font-mono text-[#52677D] mt-1">{stage.commandsAndSymbols}</p>
                  </div>
                </div>

                {!isLast && <DraftingCurvedConnector fromLeftToRight={isLeft} />}

                {!isLast && (
                  <div className="flex lg:hidden justify-center py-1">
                    <div className="w-0.5 h-6 bg-gradient-to-b from-[#1677FF] to-[#36C5F0] rounded-full" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </section>

      {/* ── 4. REUSABLE STAGE EXPLANATION MODAL POPUP ── */}
      <DraftingStageModal
        stage={selectedStage}
        isOpen={isModalOpen}
        standard={standard}
        onClose={() => setIsModalOpen(false)}
        onSelectStage={(id) => openStageModal(id)}
      />
    </div>
  );
}
