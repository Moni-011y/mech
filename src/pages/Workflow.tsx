import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Navbar from '../components/Navigation/Navbar';
import Footer from '../components/Navigation/Footer';
import IndustrialPipeline from '../components/Workflow/IndustrialPipeline';
import DraftingPipeline from '../components/Workflow/DraftingPipeline';
import WorkflowOverview from '../components/Workflow/WorkflowOverview';
import EngineeringAnalysisWorkflow from '../components/Workflow/EngineeringAnalysisWorkflow';
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
  SectionTransition,
  JITTER_EASE,
} from '../components/Motion/MotionPrimitives';

type WorkflowTab = 'overview' | 'design-engineer' | 'drafting' | 'analyse-project';

export default function Workflow() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as WorkflowTab) || 'design-engineer';
  const [activeTab, setActiveTab] = useState<WorkflowTab>(initialTab);

  // Sync tab with URL search parameter
  useEffect(() => {
    const tabParam = searchParams.get('tab') as WorkflowTab;
    if (tabParam && ['overview', 'design-engineer', 'drafting', 'analyse-project'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const changeTab = (tab: WorkflowTab) => {
    setActiveTab(tab);
    if (tab === 'overview') {
      setSearchParams({ tab: 'overview' });
    } else {
      setSearchParams({ tab });
    }
  };

  // Section 1: Design Engineer State
  const [deResponsibility, setDeResponsibility] = useState('Product Development');

  // Design Engineer Responsibilities (Book Chapter 1)
  const deResponsibilities: Record<string, { desc: string; icon: string }> = {
    'Product Development': {
      desc: 'Creating new products from concept to manufacturing stage.',
      icon: '💡',
    },
    'Product Modification': {
      desc: 'Improving existing products based on customer requirements.',
      icon: '🔧',
    },
    'Drafting and Documentation': {
      desc: 'Preparing manufacturing drawings and technical documentation.',
      icon: '📐',
    },
    'Design Validation': {
      desc: 'Ensuring designs meet functional requirements.',
      icon: '✅',
    },
    Coordination: {
      desc: 'Working with production, quality, procurement, and customers.',
      icon: '🤝',
    },
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-text-primary">
      <Navbar />

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 flex-1">
        {/* Top Header & Visual Sub-Tabs */}
        <FadeIn className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold tracking-wider uppercase">
            Textbook Chapters 1 &amp; 7 • Industrial Workflows
          </div>

          <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-tech">
                {activeTab === 'overview' && 'Workflow Disciplines'}
                {activeTab === 'design-engineer' && 'Industrial Design Engineering Pipeline'}
                {activeTab === 'drafting' && 'Engineering Drafting Workflow'}
                {activeTab === 'analyse-project' && 'Engineering Analysis Project Workflow'}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                {activeTab === 'overview' && 'Structured Industrial Engineering Process Frameworks'}
                {activeTab === 'design-engineer' && 'From customer requirements to final production — a structured engineering design process.'}
                {activeTab === 'drafting' && 'From 3D Model to Manufacturing-Ready Engineering Drawing'}
                {activeTab === 'analyse-project' && 'From CAD preparation to design optimization — a systematic process for evaluating engineering performance before manufacturing.'}
              </p>
            </div>

            {/* Visual Workflow Map Top Selectors */}
            <div className="inline-flex flex-wrap bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1 self-start lg:self-auto">
              {[
                { id: 'overview' as WorkflowTab, label: '📋 Overview' },
                { id: 'design-engineer' as WorkflowTab, label: '⚙️ Design Engineer' },
                { id: 'drafting' as WorkflowTab, label: '📐 Drafting' },
                { id: 'analyse-project' as WorkflowTab, label: '📊 Analyse Project' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => changeTab(t.id)}
                  className={`relative px-3 sm:px-4 py-2 rounded-lg text-xs font-bold transition-colors z-10 ${
                    activeTab === t.id
                      ? 'text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {activeTab === t.id && (
                    <motion.span
                      layoutId="workflowTabPill"
                      transition={{ duration: 0.25, ease: JITTER_EASE }}
                      className="absolute inset-0 bg-blue-600 rounded-lg shadow-sm -z-10"
                    />
                  )}
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </FadeIn>

        <AnimatePresence mode="wait">
          {/* ========================================================= */}
          {/* TAB 0: OVERVIEW / WORKFLOW CATEGORIES HUB                 */}
          {/* ========================================================= */}
          {activeTab === 'overview' && (
            <SectionTransition transitionKey="overview">
              <WorkflowOverview onSelectCategory={(cat) => changeTab(cat)} />
            </SectionTransition>
          )}

          {/* ========================================================= */}
          {/* TAB 1: DESIGN ENGINEER WORKFLOW — Industrial Pipeline     */}
          {/* ========================================================= */}
          {activeTab === 'design-engineer' && (
            <SectionTransition transitionKey="design-engineer" className="space-y-8">
              {/* Secondary link to Engineering Analysis workflow */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold tracking-wide uppercase">
                    <span className="w-2 h-2 rounded-full bg-blue-600" />
                    Chapter 1 • Design Engineering
                  </span>
                </div>
                <button
                  onClick={() => changeTab('analyse-project')}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-blue-600 text-xs font-bold border border-slate-200 hover:border-blue-300 transition shadow-xs group"
                  title="Switch to 8-Stage Engineering Analysis Project Workflow"
                >
                  <span>📊</span>
                  <span>View Engineering Analysis Workflow (8 Stages)</span>
                  <span className="transition-transform group-hover:translate-x-0.5">→</span>
                </button>
              </div>

              {/* 11-Stage Industrial Pipeline — Primary Design Engineer Content */}
              <IndustrialPipeline onBack={() => changeTab('overview')} />

              {/* Textbook Intro Box */}
              <FadeIn className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
                <h2 className="text-base font-bold text-blue-700 uppercase tracking-wider">
                  Book Definition: What is Design Engineering?
                </h2>
                <p className="text-sm text-slate-700 leading-relaxed">
                  As defined in <strong>Chapter 1 of Mechanical Industrial Book</strong>, Design Engineering is the process of creating <strong>Products, Machines, Tools, Equipment, and Systems</strong> that fulfill:
                </p>
                <StaggerContainer staggerDelay={0.05} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-bold">
                  {[
                    '1. Functional Requirements',
                    '2. Manufacturing Requirements',
                    '3. Safety Requirements',
                    '4. Economic Requirements',
                  ].map((req) => (
                    <StaggerItem key={req}>
                      <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-center text-blue-700 hover:border-blue-300 hover:bg-white transition-colors">
                        {req}
                      </div>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              </FadeIn>

              {/* Design Engineer Responsibilities (Workstation) */}
              <FadeIn className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Design Engineer Responsibilities (Click to inspect)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {Object.keys(deResponsibilities).map((key) => {
                    const item = deResponsibilities[key];
                    const isSelected = deResponsibility === key;
                    return (
                      <motion.button
                        key={key}
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setDeResponsibility(key)}
                        className={`p-4 rounded-xl border text-left transition-colors ${
                          isSelected
                            ? 'bg-blue-50 border-blue-500 text-slate-900 shadow-sm ring-1 ring-blue-500'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 hover:border-blue-300'
                        }`}
                      >
                        <div className="text-2xl mb-2">{item.icon}</div>
                        <h4 className="text-xs font-bold leading-snug">{key}</h4>
                      </motion.button>
                    );
                  })}
                </div>

                <motion.div
                  key={deResponsibility}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: JITTER_EASE }}
                  className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-sm text-slate-800"
                >
                  <span className="font-bold text-blue-700 text-xs uppercase block mb-1">
                    Selected Responsibility: {deResponsibility}
                  </span>
                  <p className="text-slate-600 text-sm">{deResponsibilities[deResponsibility].desc}</p>
                </motion.div>
              </FadeIn>
            </SectionTransition>
          )}

          {/* ========================================================= */}
          {/* TAB 2: DRAFTING WORKFLOW                                   */}
          {/* ========================================================= */}
          {activeTab === 'drafting' && (
            <SectionTransition transitionKey="drafting" className="space-y-8">
              {/* 10-Stage Interactive Engineering Drafting Pipeline (Book Page 33) */}
              <DraftingPipeline onBack={() => changeTab('overview')} />
            </SectionTransition>
          )}

          {/* ========================================================= */}
          {/* TAB 3: ANALYSE PROJECT WORKFLOW                           */}
          {/* ========================================================= */}
          {activeTab === 'analyse-project' && (
            <SectionTransition transitionKey="analyse-project" className="space-y-8">
              <EngineeringAnalysisWorkflow onBackToOverview={() => changeTab('overview')} useVideoPlayer={true} />
            </SectionTransition>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
