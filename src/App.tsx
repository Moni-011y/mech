import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import Home from './pages/Home';
import Workflow from './pages/Workflow';
import Projects from './pages/Projects';
import Topics from './pages/Topics';
import GearLab from './pages/GearLab';
import GdtLab from './pages/GdtLab';
import BomLab from './pages/BomLab';

import SheetMetal from './pages/SheetMetal';
import GdtFundamentals from './pages/GdtFundamentals';
import ToleranceModule from './pages/ToleranceModule';
import BilateralIntroductionPage from './pages/BilateralIntroductionPage';
import EqualBilateralPage from './pages/EqualBilateralPage';
import UnequalBilateralPage from './pages/UnequalBilateralPage';
import UnilateralIntroductionPage from './pages/UnilateralIntroductionPage';
import PositiveUnilateralPage from './pages/PositiveUnilateralPage';
import NegativeUnilateralPage from './pages/NegativeUnilateralPage';
import LimitIntroductionPage from './pages/LimitIntroductionPage';
import GdtSymbolPage from './pages/GdtSymbolPage';
import StackedLimitPage from './pages/StackedLimitPage';
import SingleLineLimitPage from './pages/SingleLineLimitPage';
import ErrorBoundary from './components/ErrorBoundary';

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ErrorBoundary fallbackTitle="Application View Error">
          <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/workflow" element={<Workflow />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/topics" element={<Topics />} />
          <Route path="/topics/*" element={<Topics />} />
          <Route path="/gear-lab" element={<GearLab />} />
          <Route path="/gdt-lab" element={<GdtLab />} />
          <Route path="/bom-calculator" element={<BomLab />} />
          <Route path="/standards" element={<Navigate to="/standards/gdt" replace />} />
          <Route path="/standards/gdt" element={<GdtFundamentals />} />
          <Route path="/standards/tolerance" element={<ToleranceModule />} />
          <Route path="/standards/tolerance/bilateral" element={<BilateralIntroductionPage />} />
          <Route path="/standards/tolerance/bilateral/equal" element={<EqualBilateralPage />} />
          <Route path="/standards/tolerance/bilateral/unequal" element={<UnequalBilateralPage />} />
          <Route path="/standards/tolerance/unilateral" element={<UnilateralIntroductionPage />} />
          <Route path="/standards/tolerance/unilateral/positive" element={<PositiveUnilateralPage />} />
          <Route path="/standards/tolerance/unilateral/negative" element={<NegativeUnilateralPage />} />
          <Route path="/standards/tolerance/limit" element={<LimitIntroductionPage />} />
          <Route path="/standards/tolerance/geometrical/:symbolId" element={<GdtSymbolPage />} />
          <Route path="/standards/tolerance/limit/stacked" element={<StackedLimitPage />} />
          <Route path="/standards/tolerance/limit/single-line" element={<SingleLineLimitPage />} />
          <Route path="/sheet-metal" element={<SheetMetal />} />
          {/* Catch-all route redirects to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </ErrorBoundary>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
