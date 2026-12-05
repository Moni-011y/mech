import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import MechanicalViewer from '../MechanicalViewer/MechanicalViewer';
import AnalysisWorkflowVideoPlayer from './AnalysisWorkflowVideoPlayer';
import AnalysisStageModal from './AnalysisStageModal';
import Analysis3DStoryWorkflow from './Analysis3DStoryWorkflow';
import { JITTER_EASE, TextReveal } from '../Motion/MotionPrimitives';
import {
  CadModelStageIcon,
  MaterialAssignmentStageIcon,
  MeshingStageIcon,
  BoundaryConditionsStageIcon,
  LoadApplicationStageIcon,
  SolverExecutionStageIcon,
  ResultInterpretationStageIcon,
  OptimizationStageIcon,
  StaticStructuralIcon,
  ThermalAnalysisIcon,
  FatigueAnalysisIcon,
  VibrationAnalysisIcon,
  CfdAnalysisIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
} from './WorkflowIcons';

export interface AnalysisStageData {
  id: number;
  numberStr: string;
  name: string;
  shortDesc: string;
  desc: string;
  keyPoints: string[];
  icon: React.ComponentType<{ className?: string; size?: number }>;
  category: string;
  toolsAndStandards: string;
  deliverable: string;
}

export const ANALYSIS_WORKFLOW_STAGES: AnalysisStageData[] = [
  {
    id: 1,
    numberStr: '01',
    name: 'CAD Model',
    shortDesc: 'Prepare the 3D CAD model of the component or assembly for engineering analysis.',
    desc: 'Prepare the 3D CAD model of the component or assembly for engineering analysis. Remove non-structural cosmetic features, verify geometry water-tightness, and ensure clean solid topologies suitable for element discretization.',
    keyPoints: [
      'Geometry clean-up & defeaturing (removing non-essential fillets/small chamfers)',
      'Mid-surface generation for thin-walled sheet metal structures',
      'Solid continuum volume verification for accurate discretization',
      'Neutral STEP AP242 / Parasolid CAD export for solver geometry import',
    ],
    icon: CadModelStageIcon,
    category: 'PRE-PROCESSING',
    toolsAndStandards: 'SolidWorks, PTC Creo, Siemens NX, STEP AP242, IGES',
    deliverable: 'Clean Defeatured CAD Solid Geometry',
  },
  {
    id: 2,
    numberStr: '02',
    name: 'Material Assignment',
    shortDesc: 'Assign suitable material properties to the CAD model for the intended analysis.',
    desc: 'Assign suitable material properties to the CAD model for the intended analysis. Specify physical, elastic, thermal, and plastic material behavior required by the governing numerical equations.',
    keyPoints: [
      'Modulus of Elasticity (Young’s Modulus E) & Poisson’s Ratio (ν)',
      'Mass density (ρ) for inertial & gravitational load calculations',
      'Yield strength (σy) and Ultimate Tensile Strength (UTS)',
      'Thermal expansion coefficients & S-N fatigue curve parameters',
    ],
    icon: MaterialAssignmentStageIcon,
    category: 'MATERIAL PROPERTIES',
    toolsAndStandards: 'ASTM Material Standards, ISO Material Database, MatWeb Libraries',
    deliverable: 'Constitutive Material Property Definition',
  },
  {
    id: 3,
    numberStr: '03',
    name: 'Meshing',
    shortDesc: 'Divide the geometry into smaller elements to enable numerical analysis.',
    desc: 'Divide the geometry into smaller elements to enable numerical analysis. Discretize the solid continuous continuum into finite elements connected at nodes to construct the stiffness matrix.',
    keyPoints: [
      'Element selection: 10-node Tetrahedral or 20-node Hexahedral brick elements',
      'Global element sizing & localized mesh refinement at stress concentration zones',
      'Aspect ratio, Jacobian, skewness, and element distortion quality checks',
      'Mesh convergence study to verify independence of results from mesh density',
    ],
    icon: MeshingStageIcon,
    category: 'DISCRETIZATION',
    toolsAndStandards: 'Tetrahedral / Hexahedral Mesh Algorithms, Convergence Criteria',
    deliverable: 'Converged Finite Element Mesh (Nodes & Elements)',
  },
  {
    id: 4,
    numberStr: '04',
    name: 'Boundary Conditions',
    shortDesc: 'Define the supports, constraints, and relevant model conditions.',
    desc: 'Define the supports, constraints, and relevant model conditions. Restrict rigid-body degrees of freedom (translation and rotation) to accurately mimic the physical mounting and assembly environment.',
    keyPoints: [
      'Fixed supports (locking all 6 translational & rotational DOFs)',
      'Pin joints, cylindrical supports, and frictionless sliding planes',
      'Symmetry boundary conditions to reduce computational domain by half',
      'Contact formulations between mating parts (bonded, no-separation, frictional)',
    ],
    icon: BoundaryConditionsStageIcon,
    category: 'CONSTRAINTS',
    toolsAndStandards: 'Degrees of Freedom (DOF) Rules, Kinematic Constraints',
    deliverable: 'Physically Constrained Kinematic Boundary Framework',
  },
  {
    id: 5,
    numberStr: '05',
    name: 'Load Application',
    shortDesc: 'Apply the required forces, loads, or operating conditions to the model.',
    desc: 'Apply the required forces, loads, or operating conditions to the model. Represent real-world service conditions including mechanical forces, pressures, moments, and environmental accelerations.',
    keyPoints: [
      'Concentrated force vectors and distributed surface pressures',
      'Torque and rotational bending moments applied through remote connection points',
      'Gravitational acceleration (1G = 9.81 m/s²) and centrifugal body forces',
      'Thermal temperature gradient loads and dynamic cyclic load profiles',
    ],
    icon: LoadApplicationStageIcon,
    category: 'LOADING',
    toolsAndStandards: 'Operational Duty Cycles, ISO/ASME Load Standards',
    deliverable: 'Defined Force Vectors, Pressure & Operating Payload',
  },
  {
    id: 6,
    numberStr: '06',
    name: 'Solver Execution',
    shortDesc: "Execute the solver to calculate the component's response under the defined conditions.",
    desc: "Execute the solver to calculate the component's response under the defined conditions. Solve the global matrix equation [K]{u} = {F} to compute nodal displacements, reaction forces, and internal stresses.",
    keyPoints: [
      'Stiffness matrix formulation: [K]{u} = {F} (Stiffness × Displacement = Force)',
      'Direct sparse matrix inversion and iterative preconditioned conjugate gradient solvers',
      'Nonlinear Newton-Raphson iteration for contact, geometric, or material plasticity',
      'Solver residual convergence monitoring and equilibrium verification',
    ],
    icon: SolverExecutionStageIcon,
    category: 'SOLVER COMPUTE',
    toolsAndStandards: 'Sparse Matrix Solvers, FEA Finite Element Engine Algorithms',
    deliverable: 'Computed Displacement, Strain & Stress Vector Fields',
  },
  {
    id: 7,
    numberStr: '07',
    name: 'Result Interpretation',
    shortDesc: 'Evaluate the analysis results, including total deformation, equivalent stress, factor of safety, and life prediction where applicable.',
    desc: 'Evaluate the analysis results, including total deformation, equivalent stress, factor of safety, and life prediction where applicable. Compare computed values against design limits to evaluate structural integrity.',
    keyPoints: [
      'Total deformation contour map (verifying maximum deflection is within allowable limits)',
      'von Mises equivalent stress distribution (identifying peak stress locations)',
      'Factor of Safety (FoS) evaluation against material yield strength (target FoS ≥ 2.0)',
      'Predicted fatigue life & damage accumulation under cyclic operational history',
    ],
    icon: ResultInterpretationStageIcon,
    category: 'POST-PROCESSING',
    toolsAndStandards: 'von Mises Yield Criterion, Wöhler S-N Curves, Goodman Diagram',
    deliverable: 'Structural Verification & Performance Assessment Dossier',
  },
  {
    id: 8,
    numberStr: '08',
    name: 'Optimization',
    shortDesc: 'Review the results and identify opportunities to improve the design while meeting engineering requirements.',
    desc: 'Review the results and identify opportunities to improve the design while meeting engineering requirements. Iterate geometry to reduce component mass, eliminate high-stress hot spots, and ensure manufacturing viability.',
    keyPoints: [
      'Identify low-stress material regions for weight reduction and material savings',
      'Increase fillet radii and add gussets to disperse stress concentrations',
      'Parametric wall thickness optimization while maintaining minimum FoS ≥ 2.0',
      'Design for Manufacturability (DFM) verification for casting, forging, or machining',
    ],
    icon: OptimizationStageIcon,
    category: 'DESIGN ITERATION',
    toolsAndStandards: 'Topology Optimization, Parametric Design Iteration, DFM Guidelines',
    deliverable: 'Optimized Manufacturing-Ready Engineering Design',
  },
];

// 5 Types of Engineering Analysis
export const ANALYSIS_TYPES = [
  {
    id: 'structural',
    name: 'Static Structural Analysis',
    desc: 'Evaluates stress and deformation under steady-state operating loads.',
    icon: StaticStructuralIcon,
    badge: 'STRUCTURAL',
    keyMetric: 'von Mises Stress & Deflection',
    equation: '[K]{u} = {F}',
    application: 'Brackets, chassis, shafts, frames, and pressure vessels',
  },
  {
    id: 'thermal',
    name: 'Thermal Analysis',
    desc: 'Evaluates temperature distribution and heat dissipation across solid bodies.',
    icon: ThermalAnalysisIcon,
    badge: 'THERMAL',
    keyMetric: 'Temperature Gradients & Heat Flux',
    equation: 'q = -k ∇T',
    application: 'Heat sinks, brake rotors, engine blocks, and electronic enclosures',
  },
  {
    id: 'fatigue',
    name: 'Fatigue Analysis',
    desc: 'Evaluates predicted component life under cyclic loading and repeated stress reversals.',
    icon: FatigueAnalysisIcon,
    badge: 'FATIGUE LIFE',
    keyMetric: 'Cycles to Failure & Damage Index',
    equation: "S_a = σ_f' (2N_f)^b",
    application: 'Suspension springs, rotating axles, gear teeth, and linkage pins',
  },
  {
    id: 'vibration',
    name: 'Vibration Analysis',
    desc: 'Studies natural frequencies and vibration behavior to avoid resonance catastrophe.',
    icon: VibrationAnalysisIcon,
    badge: 'DYNAMICS',
    keyMetric: 'Modal Frequencies & Mode Shapes',
    equation: 'det([K] - ω²[M]) = 0',
    application: 'Rotating machinery, turbine blades, motor mounts, and brackets',
  },
  {
    id: 'cfd',
    name: 'Computational Fluid Dynamics (CFD)',
    desc: 'Evaluates fluid flow behavior, pressure drops, drag forces, and turbulence.',
    icon: CfdAnalysisIcon,
    badge: 'FLUID FLOW',
    keyMetric: 'Velocity Vectors & Pressure Contours',
    equation: '∂(ρu)/∂t + ∇·(ρuu) = -∇p + μ∇²u',
    application: 'Manifolds, cooling airducts, pumps, aerodynamic fairings, and valves',
  },
];

interface EngineeringAnalysisWorkflowProps {
  onBackToOverview?: () => void;
  onSwitchToIndustrialPipeline?: () => void;
  useVideoPlayer?: boolean;
}

function AnalysisCurvedConnector({ fromLeftToRight }: { fromLeftToRight: boolean }) {
  const shouldReduceMotion = useReducedMotion();
  const pathD = fromLeftToRight
    ? 'M 140 0 C 140 38, 460 22, 460 60'
    : 'M 460 0 C 460 38, 140 22, 140 60';

  return (
    <div className="hidden lg:block w-full h-14 relative pointer-events-none select-none">
      <svg className="w-full h-full overflow-visible" viewBox="0 0 600 60" preserveAspectRatio="none">
        <defs>
          <linearGradient id="analysisCircuitGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1677FF" />
            <stop offset="100%" stopColor="#36C5F0" />
          </linearGradient>
        </defs>
        <path d={pathD} fill="none" stroke="#DCEBFA" strokeWidth="3" strokeLinecap="round" />
        <motion.path
          d={pathD}
          fill="none"
          stroke="url(#analysisCircuitGrad)"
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

function AnalysisStageCard({
  stage,
  index,
  isSelected,
  isExplored,
  onSelect,
}: {
  stage: AnalysisStageData;
  index: number;
  isSelected: boolean;
  isExplored: boolean;
  onSelect: () => void;
}) {
  const StageIcon = stage.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.3), ease: JITTER_EASE }}
      whileHover={{ y: -4 }}
      onClick={onSelect}
      className={`group relative rounded-2xl border p-5 sm:p-6 bg-white cursor-pointer transition-all duration-300 ${
        isSelected
          ? 'border-[#1677FF] ring-2 ring-[#1677FF]/25 shadow-[0_14px_36px_rgba(22,119,255,0.18)]'
          : 'border-[#DCEBFA] hover:border-[#1677FF]/60 shadow-sm hover:shadow-[0_12px_32px_rgba(22,119,255,0.14)]'
      }`}
    >
      {/* Top Row: Stage Number, Category, Icon */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#1677FF] to-[#36C5F0] text-white font-mono font-bold text-sm shadow-sm">
            {stage.numberStr}
          </span>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#1677FF] block">
              {stage.category}
            </span>
            {isExplored && (
              <span className="text-[10px] font-mono font-semibold text-emerald-600">
                ✓ Explored
              </span>
            )}
          </div>
        </div>

        <div className="w-10 h-10 rounded-xl bg-[#F0F7FF] border border-[#DCEBFA] text-[#1677FF] flex items-center justify-center shrink-0 group-hover:bg-[#1677FF] group-hover:text-white transition-colors">
          <StageIcon className="w-5 h-5" />
        </div>
      </div>

      {/* Title & Short Description */}
      <h3 className="text-lg font-extrabold text-[#102A43] tracking-tight group-hover:text-[#1677FF] transition-colors">
        {stage.name}
      </h3>
      <p className="text-sm text-[#52677D] leading-relaxed mt-1.5 line-clamp-2">
        {stage.shortDesc}
      </p>

      {/* Footer Action */}
      <div className="mt-4 pt-3 border-t border-[#DCEBFA]/70 flex items-center justify-between">
        <span className="text-[11px] font-mono text-[#52677D] truncate max-w-[65%]">
          {stage.deliverable}
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1677FF] group-hover:translate-x-0.5 transition-transform">
          Explore Stage
          <ArrowRightIcon className="w-3.5 h-3.5" />
        </span>
      </div>
    </motion.div>
  );
}

export default function EngineeringAnalysisWorkflow({
  onBackToOverview,
  useVideoPlayer = false,
}: EngineeringAnalysisWorkflowProps) {
  const [selectedStageId, setSelectedStageId] = useState<number>(1);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [exploredIds, setExploredIds] = useState<number[]>([]);
  const [selectedAnalysisType, setSelectedAnalysisType] = useState<string>('structural');

  const selectedStage =
    ANALYSIS_WORKFLOW_STAGES.find((s) => s.id === selectedStageId) || ANALYSIS_WORKFLOW_STAGES[0];
  const activeAnalysisType =
    ANALYSIS_TYPES.find((t) => t.id === selectedAnalysisType) || ANALYSIS_TYPES[0];
  const exploredPercent = Math.round((exploredIds.length / ANALYSIS_WORKFLOW_STAGES.length) * 100);

  const openStageModal = (id: number) => {
    setSelectedStageId(id);
    setExploredIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-10 pb-8">
      {/* ── 1. ANIMATED ENGINEERING ANALYSIS HERO ── */}
      <section className="relative rounded-3xl border border-[#DCEBFA] bg-gradient-to-br from-white via-[#F0F7FF] to-[#E8F3FF] p-6 sm:p-10 overflow-hidden shadow-sm">
        <div
          className="absolute inset-0 opacity-35 pointer-events-none animate-grid-drift"
          style={{
            backgroundImage:
              'linear-gradient(to right, #DCEBFA 1px, transparent 1px), linear-gradient(to bottom, #DCEBFA 1px, transparent 1px)',
            backgroundSize: '30px 30px',
          }}
        />

        {/* Floating FEA Mesh & Stress Contour Accent */}
        <svg
          className="hidden md:block absolute right-8 top-6 w-52 h-44 opacity-25 pointer-events-none"
          viewBox="0 0 220 180"
          fill="none"
        >
          <motion.polygon
            points="40,130 110,35 180,130"
            stroke="#1677FF"
            strokeWidth="1.8"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, ease: JITTER_EASE }}
          />
          <motion.line
            x1="75" y1="82" x2="145" y2="82"
            stroke="#36C5F0" strokeWidth="1.5"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, delay: 0.2 }}
          />
          <text x="138" y="34" fill="#1677FF" fontSize="11" fontFamily="monospace" fontWeight="bold">[K]&#123;u&#125; = &#123;F&#125;</text>
          <text x="138" y="150" fill="#36C5F0" fontSize="10" fontFamily="monospace" fontWeight="bold">FoS ≥ 2.0</text>
        </svg>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {onBackToOverview && (
                <button
                  type="button"
                  onClick={onBackToOverview}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white hover:bg-[#E8F3FF] text-[#102A43] text-xs font-bold border border-[#DCEBFA] transition"
                >
                  <ArrowLeftIcon className="w-3.5 h-3.5 text-[#1677FF]" />
                  <span>Workflow Overview</span>
                </button>
              )}
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#DCEBFA] text-[#1677FF] text-xs font-mono font-bold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-[#36C5F0] animate-pulse" />
                8 STAGES • FINITE ELEMENT &amp; SIMULATION WORKFLOW
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#102A43] tracking-tight leading-tight font-tech">
              <TextReveal
                text="Engineering Analysis Project Workflow"
                highlightWords={['Analysis', 'Workflow']}
                highlightClassName="text-transparent bg-clip-text bg-gradient-to-r from-[#1677FF] to-[#36C5F0]"
                delay={0.05}
                stagger={0.07}
              />
            </h1>

            <p className="text-sm sm:text-base text-[#52677D] leading-relaxed">
              From CAD preparation to design optimization — a systematic process for evaluating engineering performance before manufacturing.
            </p>
          </div>
        </div>

        {/* Explored Progress Bar */}
        <div className="relative z-10 mt-6 pt-4 border-t border-[#DCEBFA] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className="text-[#52677D]">
              Active Stage: <strong className="text-[#102A43]">Stage {selectedStage.numberStr} — {selectedStage.name}</strong>
            </span>
            <span className="text-[#1677FF] font-bold">
              {exploredIds.length}/{ANALYSIS_WORKFLOW_STAGES.length} Stages Explored ({exploredPercent}%)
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

      {/* ── 2. DEDICATED ENGINEERING ANALYSIS VIDEO SECTION (SEPARATE & ALWAYS VISIBLE) ── */}
      <section className="bg-white rounded-3xl border border-[#DCEBFA] p-5 sm:p-7 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DCEBFA] pb-3">
          <div>
            <span className="text-[10px] font-mono font-bold text-[#1677FF] uppercase tracking-wider block">
              Real-World Simulation Walkthrough
            </span>
            <h2 className="text-lg sm:text-xl font-black text-[#102A43] font-tech">
              Engineering Analysis Workflow Video
            </h2>
          </div>
          <span className="text-xs font-mono text-[#52677D] bg-[#F0F7FF] px-3 py-1 rounded-full border border-[#DCEBFA] self-start sm:self-auto">
            Plays independently while exploring stages
          </span>
        </div>

        {useVideoPlayer ? (
          <AnalysisWorkflowVideoPlayer
            stageName="Engineering Analysis Workflow"
            className="aspect-video max-h-[460px] w-full rounded-2xl"
          />
        ) : (
          <div className="rounded-2xl overflow-hidden border border-[#DCEBFA]">
            <MechanicalViewer>
              <div className="p-8 text-center text-sm text-[#52677D]">
                3D FEA Simulation Viewport
              </div>
            </MechanicalViewer>
          </div>
        )}
      </section>

      {/* ── 3. 3D STORYTELLING ENGINEERING ANALYSIS WORKFLOW (8 STAGES) ── */}
      <Analysis3DStoryWorkflow
        stages={ANALYSIS_WORKFLOW_STAGES}
        selectedStageId={selectedStageId}
        exploredIds={exploredIds}
        isModalOpen={isModalOpen}
        onSelectStage={openStageModal}
      />

      {/* ── 4. TYPES OF ENGINEERING ANALYSIS (5 COMPACT CARDS) ── */}
      <section className="bg-white rounded-3xl border border-[#DCEBFA] p-6 sm:p-8 shadow-sm space-y-5">
        <div>
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F0F7FF] border border-[#DCEBFA] text-[#1677FF] text-xs font-mono font-bold tracking-wider uppercase">
            NUMERICAL METHODS
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102A43] tracking-tight mt-2 font-tech">
            Types of Engineering Analysis
          </h2>
          <p className="text-xs sm:text-sm text-[#52677D] mt-1">
            Select an analysis discipline to inspect its physical parameters and governing equations.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {ANALYSIS_TYPES.map((type) => {
            const Icon = type.icon;
            const isActive = selectedAnalysisType === type.id;
            return (
              <button
                key={type.id}
                type="button"
                onClick={() => setSelectedAnalysisType(type.id)}
                className={`text-left p-4 rounded-2xl border transition-all duration-200 ${
                  isActive
                    ? 'bg-[#F0F7FF] border-[#1677FF] ring-2 ring-[#1677FF]/20 shadow-md'
                    : 'bg-white border-[#DCEBFA] hover:border-[#1677FF]/50 hover:bg-[#F8FBFF]'
                }`}
              >
                <div className="flex items-center justify-between mb-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      isActive ? 'bg-[#1677FF] text-white' : 'bg-[#F0F7FF] text-[#1677FF]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#1677FF]">
                    {type.badge}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#102A43] leading-snug">{type.name}</h3>
                <p className="text-xs text-[#52677D] mt-1 leading-relaxed">{type.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Active Analysis Type Details */}
        <div className="rounded-2xl bg-[#F0F7FF] border border-[#DCEBFA] p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52677D] block">
              Key Metric
            </span>
            <p className="text-sm font-bold text-[#102A43] mt-0.5">{activeAnalysisType.keyMetric}</p>
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52677D] block">
              Governing Equation
            </span>
            <p className="text-sm font-mono font-bold text-[#1677FF] mt-0.5">{activeAnalysisType.equation}</p>
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52677D] block">
              Typical Applications
            </span>
            <p className="text-sm text-[#334E68] mt-0.5">{activeAnalysisType.application}</p>
          </div>
        </div>
      </section>

      {/* ── 5. EXAMPLE PROJECT HIGHLIGHT: WHEELCHAIR FRAME ANALYSIS ── */}
      <section className="bg-white p-6 sm:p-8 rounded-3xl border border-[#DCEBFA] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-[#DCEBFA] pb-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F0F7FF] border border-[#DCEBFA] text-[#1677FF] text-[11px] font-mono font-bold tracking-wider uppercase mb-1.5">
              EXAMPLE PROJECT HIGHLIGHT
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#102A43] tracking-tight font-tech">
              Wheelchair Frame Analysis
            </h2>
            <p className="text-xs sm:text-sm text-[#52677D] mt-1">
              Structural FEA evaluation of a specialized tubular mobility chassis under occupant load conditions.
            </p>
          </div>
          <span className="px-3.5 py-1.5 rounded-xl bg-[#F0F7FF] border border-[#DCEBFA] text-xs font-mono font-bold text-[#1677FF] self-start sm:self-auto">
            Static Structural Discipline
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Engineering Schematic Diagram */}
          <div className="lg:col-span-6 bg-[#F8FBFF] p-5 rounded-2xl border border-[#DCEBFA] space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-[#52677D]">
              <span>Boundary Constraints &amp; Loading Diagram</span>
              <span className="text-[#1677FF] font-bold">150 kg Payload</span>
            </div>

            <div className="w-full h-56 bg-[#102A43] rounded-xl border border-[#DCEBFA] flex items-center justify-center relative overflow-hidden p-4">
              <svg viewBox="0 0 400 220" className="w-full h-full select-none">
                <defs>
                  <pattern id="analysisGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.2)" strokeWidth="0.5" />
                  </pattern>
                </defs>
                <rect width="400" height="220" fill="url(#analysisGrid)" />

                <line x1="20" y1="195" x2="380" y2="195" stroke="#475569" strokeWidth="2" strokeDasharray="4 4" />
                <text x="25" y="210" fill="#94A3B8" fontSize="9" fontFamily="monospace">GROUND CONTACT PLANE</text>

                <circle cx="110" cy="140" r="50" fill="none" stroke="#64748B" strokeWidth="2.5" />
                <circle cx="110" cy="140" r="12" fill="#1E293B" stroke="#36C5F0" strokeWidth="2" />
                <path d="M100 195 l10 -10 l10 10 z" fill="#36C5F0" opacity="0.7" />
                <text x="65" y="145" fill="#36C5F0" fontSize="9" fontFamily="monospace" fontWeight="bold">FIXED AXLE</text>

                <circle cx="310" cy="170" r="22" fill="none" stroke="#64748B" strokeWidth="2" />
                <circle cx="310" cy="170" r="6" fill="#1E293B" stroke="#36C5F0" strokeWidth="1.5" />
                <path d="M305 195 l5 -5 l5 5 z" fill="#36C5F0" opacity="0.7" />

                <line x1="110" y1="140" x2="310" y2="170" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" />
                <line x1="150" y1="144" x2="150" y2="70" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" />
                <line x1="260" y1="162" x2="260" y2="70" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" />
                <line x1="140" y1="70" x2="270" y2="70" stroke="#36C5F0" strokeWidth="6" strokeLinecap="round" />
                <line x1="150" y1="70" x2="130" y2="20" stroke="#CBD5E1" strokeWidth="4.5" strokeLinecap="round" />

                <g>
                  <line x1="175" y1="30" x2="175" y2="62" stroke="#F43F5E" strokeWidth="2.5" />
                  <polygon points="170,55 175,65 180,55" fill="#F43F5E" />
                  <line x1="205" y1="20" x2="205" y2="62" stroke="#F43F5E" strokeWidth="3" />
                  <polygon points="199,53 205,65 211,53" fill="#F43F5E" />
                  <line x1="235" y1="30" x2="235" y2="62" stroke="#F43F5E" strokeWidth="2.5" />
                  <polygon points="230,55 235,65 240,55" fill="#F43F5E" />
                  <rect x="160" y="8" width="90" height="18" rx="4" fill="#1E293B" stroke="#F43F5E" strokeWidth="1" />
                  <text x="205" y="21" fill="#FDA4AF" fontSize="10" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                    LOAD: 150 kg
                  </text>
                </g>

                <circle cx="150" cy="144" r="8" fill="#EF4444" opacity="0.75" />
                <circle cx="150" cy="144" r="14" fill="none" stroke="#EF4444" strokeWidth="1.5" strokeDasharray="2 2" />
                <text x="170" y="138" fill="#FCA5A5" fontSize="8" fontFamily="monospace">Junction Peak Stress</text>
              </svg>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#52677D]">
              <span>Boundary: Fixed rear axle hub, pinned caster pivots</span>
              <span className="text-[#1677FF] font-semibold">Load Location: Seat support tubes</span>
            </div>
          </div>

          {/* Right: Analysis Parameters */}
          <div className="lg:col-span-6 space-y-4">
            <div className="p-4 bg-[#F0F7FF] rounded-2xl border border-[#DCEBFA] space-y-2">
              <span className="text-xs font-mono font-bold text-[#1677FF] uppercase tracking-wider block">
                Material &amp; Mesh Specification
              </span>
              <p className="text-sm text-[#102A43] leading-relaxed">
                6061-T6 Aluminum Alloy tubular chassis discretized with 10-node tetrahedral elements and localized refinement at welded seat-riser junctions.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl border border-[#DCEBFA] bg-white">
                <span className="text-[11px] font-mono text-[#52677D] uppercase block">Peak von Mises Stress</span>
                <span className="text-xl font-black text-[#102A43] mt-1 block">112.4 MPa</span>
              </div>
              <div className="p-4 rounded-2xl border border-[#DCEBFA] bg-white">
                <span className="text-[11px] font-mono text-[#52677D] uppercase block">Factor of Safety (FoS)</span>
                <span className="text-xl font-black text-[#1677FF] mt-1 block">2.45 (Pass)</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. STAGE EXPLANATION MODAL POPUP ── */}
      <AnalysisStageModal
        stage={selectedStage}
        stages={ANALYSIS_WORKFLOW_STAGES}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSelectStage={(id) => openStageModal(id)}
      />
    </div>
  );
}
