import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PredictionHistoryProvider } from './context/PredictionHistoryContext';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { CreditPredictionPage } from './pages/CreditPredictionPage';
import { BatchPredictionPage } from './pages/BatchPredictionPage';
import { ExplainabilityPage } from './pages/ExplainabilityPage';
import { FairnessAnalysisPage } from './pages/FairnessAnalysisPage';
import { ModelPerformancePage } from './pages/ModelPerformancePage';
import { PredictionHistoryPage } from './pages/PredictionHistoryPage';
import { AboutProjectPage } from './pages/AboutProjectPage';

export function App() {
  return (
    <PredictionHistoryProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/predict" element={<CreditPredictionPage />} />
            <Route path="/batch" element={<BatchPredictionPage />} />
            <Route path="/explainability" element={<ExplainabilityPage />} />
            <Route path="/fairness" element={<FairnessAnalysisPage />} />
            <Route path="/performance" element={<ModelPerformancePage />} />
            <Route path="/history" element={<PredictionHistoryPage />} />
            <Route path="/about" element={<AboutProjectPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </PredictionHistoryProvider>
  );
}

export default App;
