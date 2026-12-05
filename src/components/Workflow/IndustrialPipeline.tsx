import { useState, useRef, useEffect } from 'react';
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  useMotionValue,
  useSpring,
  useTransform,
  useMotionTemplate,
} from 'framer-motion';
import type { Variants } from 'framer-motion';
import DesignWorkflowVideoPlayer from './DesignWorkflowVideoPlayer';
import DesignEngineerStageModal from './DesignEngineerStageModal';
import DiamondWorkflowChart from './DiamondWorkflowChart';
import { StageSceneAnimation } from './StageAnimations';
import FinalProductionOutcome from './FinalProductionOutcome';
import { JITTER_EASE, MagneticButton, TextReveal } from '../Motion/MotionPrimitives';
import {
  CustomerRequirementIcon,
  ConceptDevelopmentIcon,
  DesignCalculationIcon,
  Modeling3DIcon,
  EngineeringDrawingIcon,
  GdtApplicationIcon,
  BomCreationIcon,
  EngineeringAnalysisIcon,
  PrototypeManufacturingIcon,
  TestingIcon,
  FinalProductionIcon,
  ArrowLeftIcon,
  CheckIcon,
} from './WorkflowIcons';

export interface WorkflowStageData {
  id: number;
  numberStr: string;
  name: string;
  shortDesc: string;
  desc: string;
  keyPoints: string[];
  icon: React.ComponentType<{ className?: string; size?: number }>;
  category: string;
  toolsAndStandards: string;
  milestone: string;
}

export const INDUSTRIAL_PIPELINE_STAGES: WorkflowStageData[] = [
  {
    id: 1,
    numberStr: '01',
    name: 'Customer Requirement',
    shortDesc: "Identify customer needs, intended application, functional performance, safety, and constraints.",
    desc: "Identify the customer's needs, intended application, functional requirements, expected performance, safety considerations, manufacturing constraints, and economic requirements.",
    keyPoints: [
      'Functional and performance requirements',
      'Safety and reliability considerations',
      'Manufacturing feasibility',
      'Cost and application constraints',
    ],
    icon: CustomerRequirementIcon,
    category: 'REQUIREMENTS',
    toolsAndStandards: 'Voice of Customer (VoC), PRD, QFD Matrix, ISO 9001',
    milestone: 'Customer Requirements Specification Sign-off',
  },
  {
    id: 2,
    numberStr: '02',
    name: 'Concept Development',
    shortDesc: 'Develop and evaluate product concepts to identify innovative, feasible design solutions.',
    desc: 'Develop and evaluate product concepts to identify suitable design solutions. Consider innovative ideas, feasibility, functionality, and manufacturing practicality.',
    keyPoints: [
      'Idea generation',
      'Concept exploration',
      'Feasibility evaluation',
      'Concept selection',
    ],
    icon: ConceptDevelopmentIcon,
    category: 'CONCEPT',
    toolsAndStandards: 'Morphological Charts, Pugh Matrix, Hand Sketches, DFM Heuristics',
    milestone: 'Conceptual Design Review & Architecture Freeze',
  },
  {
    id: 3,
    numberStr: '03',
    name: 'Design Calculation',
    shortDesc: 'Perform design calculations to establish suitable engineering dimensions and parameters.',
    desc: 'Perform the design calculations required to establish suitable engineering dimensions and design parameters. Present calculations as a supporting engineering activity without inventing formulas, numerical results, or specifications not supplied by the reference material.',
    keyPoints: [
      'Engineering design parameters',
      'Dimensional considerations',
      'Design verification inputs',
      'Preparation for detailed modeling',
    ],
    icon: DesignCalculationIcon,
    category: 'CALCULATION',
    toolsAndStandards: 'AGMA 2001-D04, Shigley Mechanical Engineering Design, ISO 6336',
    milestone: 'Engineering Calculation Dossier Approval',
  },
  {
    id: 4,
    numberStr: '04',
    name: '3D Modeling',
    shortDesc: 'Create a three-dimensional CAD model to visualize, modify, and prepare for manufacturing.',
    desc: 'Create a three-dimensional CAD representation of the component. The model helps visualize the design, make modifications, and prepare for drawings, manufacturing, and engineering analysis.',
    keyPoints: [
      'Parametric CAD modeling',
      'Solid geometry creation',
      'Extrude, Revolve, Sweep, and Loft',
      'Pattern features and model modifications',
    ],
    icon: Modeling3DIcon,
    category: 'CAD MODELING',
    toolsAndStandards: 'Extrude, Revolve, Sweep, Loft, Pattern • SolidWorks, PTC Creo, NX',
    milestone: '3D CAD Model Verification & Interference Clearance',
  },
  {
    id: 5,
    numberStr: '05',
    name: 'Engineering Drawing',
    shortDesc: 'Convert the 3D model into a manufacturing-ready drawing with dimensions and tolerances.',
    desc: "Convert the 3D CAD model into a manufacturing-ready engineering drawing that communicates the component's geometry, dimensions, material details, tolerances, and manufacturing requirements.",
    keyPoints: [
      'Drawing views and projections',
      'Dimensions and annotations',
      'Material specifications',
      'Manufacturing documentation',
    ],
    icon: EngineeringDrawingIcon,
    category: 'DRAFTING',
    toolsAndStandards: 'ASME Y14.3, ISO 128, 1st & 3rd Angle Projections, Section Views',
    milestone: 'Manufacturing Drawing Package Release',
  },
  {
    id: 6,
    numberStr: '06',
    name: 'GD&T Application',
    shortDesc: 'Apply Geometric Dimensioning and Tolerancing to control allowable geometric variation.',
    desc: 'Apply Geometric Dimensioning and Tolerancing (GD&T) to communicate the allowable geometric variation of manufactured components and establish the required relationships between features.',
    keyPoints: [
      'Datum references',
      'Form tolerances',
      'Orientation tolerances',
      'Location and profile tolerances',
      'Runout tolerances',
    ],
    icon: GdtApplicationIcon,
    category: 'TOLERANCING',
    toolsAndStandards: 'ASME Y14.5-2018, ISO 1101, Feature Control Frames, MMC/LMC/RFS',
    milestone: 'GD&T & Tolerance Stack-up Validation Sign-off',
  },
  {
    id: 7,
    numberStr: '07',
    name: 'BOM Creation',
    shortDesc: 'Prepare the Bill of Materials listing components, parts, materials, and hardware.',
    desc: 'Prepare the Bill of Materials (BOM), listing the components, parts, materials, and hardware required for the product.',
    keyPoints: [
      'Part number',
      'Component name',
      'Material',
      'Quantity',
      'Weight and remarks',
    ],
    icon: BomCreationIcon,
    category: 'DOCUMENTATION',
    toolsAndStandards: 'ASME Y14.34, EBOM & MBOM Architecture, PLM / ERP Integration',
    milestone: 'BOM Release to Procurement & Production Planning',
  },
  {
    id: 8,
    numberStr: '08',
    name: 'Engineering Analysis',
    shortDesc: 'Evaluate design performance and behavior under operating conditions before manufacturing.',
    desc: 'Evaluate the expected behavior of the design under relevant operating conditions before manufacturing. Use appropriate engineering analysis methods to understand performance and identify opportunities for design improvement.',
    keyPoints: [
      'Static structural analysis',
      'Thermal analysis',
      'Fatigue analysis',
      'Vibration analysis',
      'Computational Fluid Dynamics (CFD)',
    ],
    icon: EngineeringAnalysisIcon,
    category: 'SIMULATION',
    toolsAndStandards: 'FEA Matrix Solvers, CFD Navier-Stokes, von Mises Yield Criterion',
    milestone: 'Engineering Analysis & Structural Verification Sign-off',
  },
  {
    id: 9,
    numberStr: '09',
    name: 'Prototype Manufacturing',
    shortDesc: 'Manufacture a physical prototype to evaluate form, functionality, assembly, and feasibility.',
    desc: "Manufacture a physical prototype based on the approved design information. The prototype helps evaluate the design's physical form, functionality, assembly, and practical manufacturability.",
    keyPoints: [
      'Prototype preparation',
      'Physical component development',
      'Assembly evaluation',
      'Manufacturing feasibility',
    ],
    icon: PrototypeManufacturingIcon,
    category: 'PROTOTYPING',
    toolsAndStandards: 'CNC 3/5-Axis Machining, Additive SLS/FDM, CAM G-code, FAI Tooling',
    milestone: 'Physical Prototype Handover & Fit-Check Approval',
  },
  {
    id: 10,
    numberStr: '10',
    name: 'Testing',
    shortDesc: 'Test the prototype against functional and performance requirements to drive improvements.',
    desc: 'Test the prototype against the intended functional and performance requirements. Record observations, identify issues, and use the findings to support design improvements.',
    keyPoints: [
      'Functional validation',
      'Performance evaluation',
      'Identification of design issues',
      'Feedback for improvement',
    ],
    icon: TestingIcon,
    category: 'VALIDATION',
    toolsAndStandards: 'ASTM / ISO Testing Standards, Strain Gauges, ALT Life Cycling, Vibration Shaker',
    milestone: 'Functional Performance Qualification Passed',
  },
  {
    id: 11,
    numberStr: '11',
    name: 'Final Production',
    shortDesc: 'Finalize approved engineering drawings, BOM, and documentation for commercial production.',
    desc: 'Finalize the design documentation and move the validated design toward production, using the approved engineering information and manufacturing requirements.',
    keyPoints: [
      'Final design review',
      'Approved engineering drawings',
      'Completed BOM and documentation',
      'Production readiness',
    ],
    icon: FinalProductionIcon,
    category: 'MANUFACTURING',
    toolsAndStandards: 'ISO 9001, PPAP Documentation, QC Inspection Routines, SOP Work Instructions',
    milestone: 'Commercial Production Release Handover',
  },
];

// Analysis sub-workflow steps for Stage 08 Highlight
export const ANALYSIS_SUB_WORKFLOW = [
  { step: 1, title: 'CAD Model', desc: 'Prepare clean 3D solid geometry for finite element discretization.' },
  { step: 2, title: 'Material Assignment', desc: 'Assign elastic modulus, Poisson ratio, density, and yield strength.' },
  { step: 3, title: 'Meshing', desc: 'Discretize solid geometry into tetrahedral or hexahedral elements.' },
  { step: 4, title: 'Boundary Conditions', desc: 'Define fixed constraints, pin joints, and frictionless supports.' },
  { step: 5, title: 'Load Application', desc: 'Apply force vectors, pressure, torque, or gravity payloads.' },
  { step: 6, title: 'Solver Execution', desc: 'Execute matrix solver algorithms to solve structural equations.' },
  { step: 7, title: 'Result Interpretation', desc: 'Evaluate von Mises stress heatmap, deformation, and Factor of Safety.' },
  { step: 8, title: 'Design Optimization', desc: 'Iterate geometry to optimize mass while maintaining FoS ≥ 2.0.' },
];

// Output categories for Stage 08
export const ANALYSIS_OUTPUT_CATEGORIES = [
  {
    name: 'Total Deformation',
    icon: '📏',
    metric: 'Max 0.42 mm Deflection',
    subtext: 'Calculated along cantilever arm under peak operational load',
    status: 'Within Tolerable Limits',
  },
  {
    name: 'Equivalent Stress',
    icon: '⚡',
    metric: 'von Mises 142.6 MPa',
    subtext: 'Below material yield strength (AISI 1045 steel: 310 MPa)',
    status: 'Safe Stress Level',
  },
  {
    name: 'Factor of Safety',
    icon: '🛡️',
    metric: 'FoS = 2.17',
    subtext: 'Exceeds target threshold (FoS ≥ 2.0 industrial guideline)',
    status: 'Approved Design Margin',
  },
  {
    name: 'Predicted Fatigue Life',
    icon: '⏳',
    metric: '1.45 × 10⁶ Cycles',
    subtext: 'High-cycle endurance prediction based on S-N stress curve',
    status: 'Meets Duty Cycle Life',
  },
];

interface IndustrialPipelineProps {
  onBack?: () => void;
  initialStageId?: number;
}

export default function IndustrialPipeline({ onBack, initialStageId = 1 }: IndustrialPipelineProps) {
  const [selectedStageId, setSelectedStageId] = useState<number>(initialStageId);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [exploredIds, setExploredIds] = useState<number[]>([]);
  const [hoveredStageId, setHoveredStageId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'pipeline' | 'grid'>('pipeline');
  const [isJourneyPlaying, setIsJourneyPlaying] = useState<boolean>(false);
  const [journeyCompleted, setJourneyCompleted] = useState<boolean>(false);

  const shouldReduceMotion = useReducedMotion();

  const selectedStage =
    INDUSTRIAL_PIPELINE_STAGES.find((s) => s.id === selectedStageId) || INDUSTRIAL_PIPELINE_STAGES[0];
  const progressPercent = journeyCompleted
    ? 100
    : Math.round((exploredIds.length / INDUSTRIAL_PIPELINE_STAGES.length) * 100);

  // Automatic Journey Timer (Mode A)
  useEffect(() => {
    if (!isJourneyPlaying) return;
    const timer = setTimeout(() => {
      if (selectedStageId < INDUSTRIAL_PIPELINE_STAGES.length) {
        setSelectedStageId((prev) => prev + 1);
      } else {
        setJourneyCompleted(true);
        setIsJourneyPlaying(false);
      }
    }, 2600);
    return () => clearTimeout(timer);
  }, [isJourneyPlaying, selectedStageId]);

  const startJourney = () => {
    if (journeyCompleted || selectedStageId >= INDUSTRIAL_PIPELINE_STAGES.length) {
      setSelectedStageId(1);
      setJourneyCompleted(false);
    }
    setIsJourneyPlaying(true);
  };

  const pauseJourney = () => {
    setIsJourneyPlaying(false);
  };

  const restartJourney = () => {
    setJourneyCompleted(false);
    setSelectedStageId(1);
    setIsJourneyPlaying(true);
  };

  const handleSelectStage = (id: number, openModal = true) => {
    setIsJourneyPlaying(false);
    setJourneyCompleted(false);
    setSelectedStageId(id);
    if (openModal) {
      setExploredIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setIsModalOpen(true);
    }
  };

  const handlePrevStage = () => {
    setIsJourneyPlaying(false);
    setJourneyCompleted(false);
    setSelectedStageId((prev) => (prev > 1 ? prev - 1 : INDUSTRIAL_PIPELINE_STAGES.length));
  };

  const handleNextStage = () => {
    setIsJourneyPlaying(false);
    if (selectedStageId < INDUSTRIAL_PIPELINE_STAGES.length) {
      setSelectedStageId((prev) => prev + 1);
    } else {
      setJourneyCompleted(true);
    }
  };

  // Keyboard navigation when modal is closed
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (isModalOpen) return;
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === 'ArrowRight') {
        handleNextStage();
      } else if (e.key === 'ArrowLeft') {
        handlePrevStage();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isModalOpen, selectedStageId]);

  // Framer Motion Animation Variants
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.04,
      },
    },
  };

  const cardVariants: Variants = {
    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: shouldReduceMotion ? 0.01 : 0.35, ease: 'easeOut' },
    },
  };

  // Row breakdown for 4-column desktop pipeline
  const row1 = INDUSTRIAL_PIPELINE_STAGES.slice(0, 4); // Stages 1, 2, 3, 4 (Left to Right)
  const row2Stage5 = INDUSTRIAL_PIPELINE_STAGES[4]; // Stage 5 (Col 4)
  const row2Stage6 = INDUSTRIAL_PIPELINE_STAGES[5]; // Stage 6 (Col 3)
  const row2Stage7 = INDUSTRIAL_PIPELINE_STAGES[6]; // Stage 7 (Col 2)
  const row2Stage8 = INDUSTRIAL_PIPELINE_STAGES[7]; // Stage 8 (Col 1)
  const row3Stage9 = INDUSTRIAL_PIPELINE_STAGES[8]; // Stage 9 (Col 1)
  const row3Stage10 = INDUSTRIAL_PIPELINE_STAGES[9]; // Stage 10 (Col 2)
  const row3Stage11 = INDUSTRIAL_PIPELINE_STAGES[10]; // Stage 11 (Col 3)

  return (
    <section
      id="industrial-design-engineering-pipeline"
      aria-label="Industrial Design Engineering Pipeline"
      className="space-y-8 animate-fadeIn"
    >
      {/* ─────────────────────────────────────────────────────────────
          1. HERO SECTION (Drafting-Matched Light-Blue UI Format)
          ───────────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-br from-white via-[#F0F7FF] to-[#E8F3FF] p-6 sm:p-10 rounded-3xl border border-[#DCEBFA] shadow-sm relative overflow-hidden space-y-6">
        <div
          className="absolute inset-0 opacity-35 pointer-events-none animate-grid-drift"
          style={{
            backgroundImage:
              'linear-gradient(to right, #DCEBFA 1px, transparent 1px), linear-gradient(to bottom, #DCEBFA 1px, transparent 1px)',
            backgroundSize: '30px 30px',
          }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-4 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              {onBack && (
                <button
                  onClick={onBack}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white hover:bg-[#E8F3FF] text-[#102A43] text-xs font-bold border border-[#DCEBFA] transition"
                >
                  <ArrowLeftIcon className="w-3.5 h-3.5 text-[#1677FF]" />
                  <span>Workflow Overview</span>
                </button>
              )}
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#DCEBFA] text-[#1677FF] text-xs font-mono font-bold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-[#36C5F0] animate-pulse" />
                11 STAGES • END-TO-END DESIGN ENGINEERING
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#102A43] tracking-tight leading-tight font-tech">
              <TextReveal
                text="Design Engineer Workflow"
                highlightWords={['Engineer', 'Workflow']}
                highlightClassName="text-transparent bg-clip-text bg-gradient-to-r from-[#1677FF] to-[#36C5F0]"
                delay={0.05}
                stagger={0.07}
              />
            </h1>

            <p className="text-sm sm:text-base text-[#52677D] leading-relaxed">
              From customer requirements to final production — watch an engineering idea transform into a validated, manufactured product.
            </p>
          </div>

          {/* Journey Playback + View Mode Controls */}
          <div className="flex flex-col items-start lg:items-end gap-2.5 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              {!isJourneyPlaying ? (
                <MagneticButton>
                  <button
                    onClick={startJourney}
                    className="px-4 py-2 rounded-xl bg-[#1677FF] hover:bg-[#1677FF]/90 text-white text-xs font-extrabold shadow-sm transition flex items-center gap-2"
                  >
                    <span>▶</span>
                    <span>{journeyCompleted ? 'Replay Journey' : 'Start 3D Journey'}</span>
                  </button>
                </MagneticButton>
              ) : (
                <button
                  onClick={pauseJourney}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold shadow-sm transition flex items-center gap-2"
                >
                  <span>⏸</span>
                  <span>Pause Journey</span>
                </button>
              )}

              <button
                onClick={restartJourney}
                className="px-3 py-2 rounded-xl bg-white hover:bg-[#E8F3FF] text-[#102A43] border border-[#DCEBFA] text-xs font-bold transition shadow-xs"
              >
                ↻ Restart
              </button>
            </div>

            <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#DCEBFA]">
              <button
                onClick={() => setViewMode('pipeline')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  viewMode === 'pipeline' ? 'bg-[#1677FF] text-white' : 'text-[#52677D] hover:text-[#102A43]'
                }`}
              >
                🗺️ Connected Pipeline
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  viewMode === 'grid' ? 'bg-[#1677FF] text-white' : 'text-[#52677D] hover:text-[#102A43]'
                }`}
              >
                📑 All 11 Stages
              </button>
            </div>
          </div>
        </div>

        {/* Explored Progress Bar */}
        <div className="relative z-10 pt-4 border-t border-[#DCEBFA] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className="text-[#52677D]">
              Active Stage: <strong className="text-[#102A43]">Stage {selectedStage.numberStr} — {selectedStage.name}</strong>
            </span>
            <span className="text-[#1677FF] font-bold">
              {exploredIds.length}/11 Stages Explored ({progressPercent}%)
            </span>
          </div>
          <div className="w-full h-2 bg-white rounded-full overflow-hidden border border-[#DCEBFA] p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#1677FF] to-[#36C5F0] transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. DEDICATED STANDALONE VIDEO SECTION (Drafting-Matched)
          ───────────────────────────────────────────────────────────── */}
      <section className="bg-white rounded-3xl border border-[#DCEBFA] p-5 sm:p-7 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DCEBFA] pb-3">
          <div>
            <span className="text-[10px] font-mono font-bold text-[#1677FF] uppercase tracking-wider block">
              Real-World Process Simulation
            </span>
            <h2 className="text-lg sm:text-xl font-black text-[#102A43] font-tech">
              Design Engineer Workflow Video
            </h2>
          </div>
          <span className="text-xs font-mono text-[#52677D] bg-[#F0F7FF] px-3 py-1 rounded-full border border-[#DCEBFA] self-start sm:self-auto">
            Plays independently while exploring stages
          </span>
        </div>

        <DesignWorkflowVideoPlayer
          stageName="Design Engineer Workflow"
          show3dToggle={false}
          className="aspect-video max-h-[460px] w-full rounded-2xl"
        />
      </section>

      {/* ─────────────────────────────────────────────────────────────
          1.5 WORKFLOW CHART TITLE SECTION
          ───────────────────────────────────────────────────────────── */}
      <div className="pt-4 pb-2 text-center space-y-3">
        <span className="inline-block text-xs font-mono font-bold uppercase tracking-[0.2em] text-[#1677FF]">
          ENGINEERING WORKFLOW
        </span>

        <div className="flex items-center justify-center gap-3">
          <svg
            className="w-7 h-7 sm:w-8 sm:h-8 text-[#1677FF] shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <h2 className="text-[28px] sm:text-[32px] lg:text-[34px] font-extrabold tracking-tight bg-gradient-to-r from-[#102A43] via-[#1677FF] to-[#36C5F0] bg-clip-text text-transparent">
            DESIGN ENGINEERING PROCESS
          </h2>
        </div>

        <div className="h-1 w-24 mx-auto rounded-full bg-gradient-to-r from-[#1677FF] to-[#36C5F0] shadow-[0_2px_12px_rgba(22,119,255,0.35)]" />

        <p className="text-sm sm:text-base text-[#52677D] max-w-2xl mx-auto leading-relaxed">
          From customer requirements to concept development, detailed engineering design, validation, and final production.
        </p>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. WORKFLOW STAGES DISPLAY: PIPELINE VIEW vs GRID VIEW
          ───────────────────────────────────────────────────────────── */}
      {viewMode === 'pipeline' ? (
        <DiamondWorkflowChart
          stages={INDUSTRIAL_PIPELINE_STAGES}
          selectedStageId={selectedStageId}
          exploredIds={exploredIds}
          isJourneyPlaying={isJourneyPlaying}
          journeyCompleted={journeyCompleted}
          onSelectStage={(id) => handleSelectStage(id, true)}
          onTriggerOutcome={() => {
            setIsJourneyPlaying(false);
            setSelectedStageId(11);
            setJourneyCompleted(true);
          }}
        />
      ) : (
        /* ─────────────────────────────────────────────────────────────
            GRID VIEW: ALL 11 STAGE CARDS SIMULTANEOUSLY (React Bits Pro)
            ───────────────────────────────────────────────────────────── */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {INDUSTRIAL_PIPELINE_STAGES.map((stage, idx) => (
            <StageCard
              key={stage.id}
              stage={stage}
              isSelected={!journeyCompleted && stage.id === selectedStageId}
              isCompleted={journeyCompleted || stage.id < selectedStageId}
              isHovered={stage.id === hoveredStageId}
              revealDelay={idx * 0.04}
              onSelect={() => handleSelectStage(stage.id, true)}
              onHover={(hov) => setHoveredStageId(hov ? stage.id : null)}
            />
          ))}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          4. REUSABLE EXPLORE STAGE MODAL POPUP (Drafting-Matched)
          ───────────────────────────────────────────────────────────── */}
      <DesignEngineerStageModal
        stage={selectedStage}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSelectStage={(id) => handleSelectStage(id, true)}
      />

      {/* ─────────────────────────────────────────────────────────────
          4. FINAL PRODUCTION OUTCOME SHOWCASE (Mode A Completion or Click)
          ───────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {journeyCompleted && (
          <FinalProductionOutcome
            onReplay={restartJourney}
            onExploreStage={(id) => handleSelectStage(id, true)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// REACT BITS PRO–INSPIRED SPOTLIGHT + 3D TILT STAGE CARD
// ─────────────────────────────────────────────────────────────────────────────
interface StageCardProps {
  stage: WorkflowStageData;
  isSelected: boolean;
  isCompleted?: boolean;
  isHovered: boolean;
  revealDelay?: number;
  onSelect: () => void;
  onHover: (hovered: boolean) => void;
}

function getSerpentineRevealDelay(stageId: number, isSelected: boolean): number {
  if (isSelected) return 0;
  if (stageId <= 4) return (stageId - 1) * 0.06;
  if (stageId <= 8) return 0.24 + (stageId - 5) * 0.06;
  return 0.48 + (stageId - 9) * 0.06;
}

function StageCard({
  stage,
  isSelected,
  isCompleted = false,
  isHovered,
  revealDelay,
  onSelect,
  onHover,
}: StageCardProps) {
  const StageIcon = stage.icon;
  const cardRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  // Cursor spotlight & 3D tilt motion values
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);

  const rotateX = useSpring(useTransform(tiltY, [-0.5, 0.5], [4, -4]), {
    stiffness: 280,
    damping: 24,
  });
  const rotateY = useSpring(useTransform(tiltX, [-0.5, 0.5], [-4, 4]), {
    stiffness: 280,
    damping: 24,
  });

  const spotlightBg = useMotionTemplate`radial-gradient(240px circle at ${mouseX}px ${mouseY}px, rgba(6, 182, 212, 0.14), rgba(37, 99, 235, 0.05) 45%, transparent 75%)`;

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
    tiltX.set(0);
    tiltY.set(0);
    onHover(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect();
    }
  };

  const computedDelay = revealDelay ?? getSerpentineRevealDelay(stage.id, isSelected);

  return (
    <motion.div
      ref={cardRef}
      tabIndex={0}
      role="button"
      aria-pressed={isSelected}
      aria-label={`Stage ${stage.numberStr}: ${stage.name}`}
      onClick={onSelect}
      onPointerMove={handlePointerMove}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={handlePointerLeave}
      onFocus={() => onHover(true)}
      onBlur={() => onHover(false)}
      onKeyDown={handleKeyDown}
      initial={
        shouldReduceMotion
          ? { opacity: 1 }
          : { opacity: 0, y: 18, scale: 0.96, filter: 'blur(4px)' }
      }
      whileInView={
        shouldReduceMotion
          ? { opacity: 1 }
          : { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }
      }
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, delay: computedDelay, ease: JITTER_EASE }}
      whileHover={
        shouldReduceMotion
          ? undefined
          : { y: -4, scale: 1.02, transition: { duration: 0.2, ease: JITTER_EASE } }
      }
      style={
        shouldReduceMotion
          ? undefined
          : {
              rotateX,
              rotateY,
              transformPerspective: 900,
              boxShadow: isSelected
                ? '0 14px 30px -10px rgba(37, 99, 235, 0.24), 0 0 0 1px rgba(37, 99, 235, 0.25)'
                : isHovered
                ? '0 16px 32px -12px rgba(8, 145, 178, 0.22)'
                : '0 4px 18px -8px rgba(8, 145, 178, 0.12)',
            }
      }
      className={`w-full h-full p-4 rounded-2xl border text-left cursor-pointer transition-colors duration-200 relative flex flex-col justify-between space-y-2.5 group overflow-hidden will-change-transform focus:outline-none focus:ring-2 focus:ring-blue-500 ${
        isSelected
          ? 'bg-white border-blue-500 ring-2 ring-blue-500/20'
          : isCompleted
          ? 'bg-emerald-50/35 border-emerald-300 hover:border-emerald-400'
          : isHovered
          ? 'bg-white border-cyan-400'
          : 'bg-white border-slate-200 hover:border-cyan-400'
      }`}
    >
      {/* Top-edge subtle inner reflection */}
      <div
        className={`pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent ${
          isSelected ? 'via-blue-500/70' : isHovered ? 'via-cyan-400/80' : 'via-cyan-400/35'
        } to-transparent transition-opacity duration-300`}
      />

      {/* React Bits Pro cursor-following radial spotlight */}
      {!shouldReduceMotion && (
        <motion.div
          className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
          style={{
            background: spotlightBg,
            opacity: isHovered || isSelected ? 1 : 0,
          }}
        />
      )}

      {/* Top Header: Badge & Icon */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span
          className={`text-[10px] font-mono font-extrabold px-2 py-0.5 rounded transition-all duration-200 ${
            isSelected
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
              : isCompleted
              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
              : isHovered
              ? 'bg-cyan-50 text-cyan-800 border border-cyan-300 shadow-xs shadow-cyan-500/20'
              : 'bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          {isCompleted ? `✓ ${stage.numberStr}` : `STAGE ${stage.numberStr}`}
        </span>
        <motion.div
          animate={
            shouldReduceMotion
              ? undefined
              : isHovered || isSelected
              ? { scale: 1.12, rotate: 6 }
              : { scale: 1, rotate: 0 }
          }
          transition={{ type: 'spring', stiffness: 360, damping: 20 }}
          className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
            isSelected
              ? 'bg-blue-600 text-white shadow-sm'
              : isCompleted
              ? 'bg-emerald-100 text-emerald-700'
              : isHovered
              ? 'bg-cyan-50 text-cyan-700 border border-cyan-200'
              : 'bg-slate-100 text-slate-500 group-hover:text-slate-900'
          }`}
        >
          <StageIcon className="w-4 h-4" />
        </motion.div>
      </div>

      {/* Unique Engineering Micro-Animation Preview */}
      <div className="relative z-10">
        <StageSceneAnimation stageId={stage.id} compact={true} />
      </div>

      {/* Title & Short Description */}
      <div className="relative z-10 space-y-1 flex-1">
        <h3
          className={`text-xs font-extrabold tracking-tight line-clamp-1 transition-colors ${
            isSelected ? 'text-blue-700' : isCompleted ? 'text-emerald-900' : 'text-slate-900 group-hover:text-cyan-700'
          }`}
        >
          {stage.name}
        </h3>
        <p className="text-[11px] text-slate-600 leading-snug line-clamp-2 group-hover:text-slate-700 transition-colors">
          {stage.shortDesc}
        </p>
      </div>

      {/* Bottom Status / Explore Stage Action */}
      <div className="relative z-10 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono">
        <span className="text-[10px] text-slate-500 truncate max-w-[100px]">{stage.category}</span>
        <span
          className={`font-bold transition-all flex items-center gap-1 ${
            isSelected ? 'text-blue-600' : isCompleted ? 'text-emerald-700' : 'text-cyan-700'
          }`}
        >
          <span>{isSelected ? '● Active' : isCompleted ? '✓ Done' : 'Explore'}</span>
          {!isSelected && !isCompleted && (
            <span className="inline-block transition-transform duration-200 group-hover:translate-x-1">→</span>
          )}
        </span>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SVG ANIMATED ENERGY CONNECTOR COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
interface ConnectorArrowProps {
  direction: 'right' | 'left' | 'down';
  isActive: boolean;
  isHighlighted: boolean;
}

function ConnectorArrow({ direction, isActive, isHighlighted }: ConnectorArrowProps) {
  const strokeColor = isHighlighted || isActive ? '#0891b2' : '#cbd5e1';
  const isFlowing = isHighlighted || isActive;

  if (direction === 'down') {
    return (
      <svg width="24" height="34" viewBox="0 0 24 34" className="overflow-visible">
        <line x1="12" y1="0" x2="12" y2="26" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
        {isFlowing && (
          <motion.line
            x1="12"
            y1="0"
            x2="12"
            y2="26"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.45, ease: JITTER_EASE }}
          />
        )}
        {isFlowing && (
          <motion.circle
            cx="12"
            r="3.2"
            fill="#06b6d4"
            animate={{ cy: [2, 24] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }}
          />
        )}
        <polygon points="7,23 17,23 12,31" fill={strokeColor} />
      </svg>
    );
  }

  const isRight = direction === 'right';
  return (
    <svg width="30" height="20" viewBox="0 0 30 20" className="overflow-visible">
      <line x1="2" y1="10" x2="28" y2="10" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
      {isFlowing && (
        <motion.line
          x1={isRight ? 2 : 28}
          y1="10"
          x2={isRight ? 24 : 6}
          y2="10"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, ease: JITTER_EASE }}
        />
      )}
      {isFlowing && (
        <motion.circle
          cy="10"
          r="3.2"
          fill="#06b6d4"
          animate={{ cx: isRight ? [3, 24] : [27, 6] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }}
        />
      )}
      {isRight ? (
        <polygon points="22,5.5 29,10 22,14.5" fill={strokeColor} />
      ) : (
        <polygon points="8,5.5 1,10 8,14.5" fill={strokeColor} />
      )}
    </svg>
  );
}
