import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import Home from './pages/Home';
import Workflow from './pages/Workflow';
import Projects from './pages/Projects';
import Topics from './pages/Topics';
import GearLab from './pages/GearLab';
import GdtLab from './pages/GdtLab';
import BomLab from './pages/BomLab';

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
import { AuthProvider } from './auth/AuthProvider';
import AuthPage from './auth/AuthPage';
import RequireAuth from './auth/RequireAuth';

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
        <ErrorBoundary fallbackTitle="Application View Error">
          <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
          <Route path="/reset-password" element={<AuthPage mode="reset" />} />
          <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
          <Route path="/workflow" element={<RequireAuth><Workflow /></RequireAuth>} />
          <Route path="/projects" element={<RequireAuth><Projects /></RequireAuth>} />
          <Route path="/topics" element={<RequireAuth><Topics /></RequireAuth>} />
          <Route path="/topics/*" element={<RequireAuth><Topics /></RequireAuth>} />
          <Route path="/gear-lab" element={<RequireAuth><GearLab /></RequireAuth>} />
          <Route path="/gdt-lab" element={<RequireAuth><GdtLab /></RequireAuth>} />
          <Route path="/bom-calculator" element={<RequireAuth><BomLab /></RequireAuth>} />
          <Route path="/standards" element={<Navigate to="/standards/gdt" replace />} />
          <Route path="/standards/gdt" element={<RequireAuth><GdtFundamentals /></RequireAuth>} />
          <Route path="/standards/tolerance" element={<RequireAuth><ToleranceModule /></RequireAuth>} />
          <Route path="/standards/tolerance/bilateral" element={<RequireAuth><BilateralIntroductionPage /></RequireAuth>} />
          <Route path="/standards/tolerance/bilateral/equal" element={<RequireAuth><EqualBilateralPage /></RequireAuth>} />
          <Route path="/standards/tolerance/bilateral/unequal" element={<RequireAuth><UnequalBilateralPage /></RequireAuth>} />
          <Route path="/standards/tolerance/unilateral" element={<RequireAuth><UnilateralIntroductionPage /></RequireAuth>} />
          <Route path="/standards/tolerance/unilateral/positive" element={<RequireAuth><PositiveUnilateralPage /></RequireAuth>} />
          <Route path="/standards/tolerance/unilateral/negative" element={<RequireAuth><NegativeUnilateralPage /></RequireAuth>} />
          <Route path="/standards/tolerance/limit" element={<RequireAuth><LimitIntroductionPage /></RequireAuth>} />
          <Route path="/standards/tolerance/geometrical/:symbolId" element={<RequireAuth><GdtSymbolPage /></RequireAuth>} />
          <Route path="/standards/tolerance/limit/stacked" element={<RequireAuth><StackedLimitPage /></RequireAuth>} />
          <Route path="/standards/tolerance/limit/single-line" element={<RequireAuth><SingleLineLimitPage /></RequireAuth>} />
          <Route path="/sheet-metal" element={<Navigate to="/topics/sheet-metal" replace />} />
          {/* Catch-all route redirects to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </ErrorBoundary>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
