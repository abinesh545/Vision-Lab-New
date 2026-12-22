import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { Loading } from '@/components/content/Widget';
import Dashboard from '@/pages/Dashboard';
import NotFound from '@/pages/NotFound';

/**
 * HashRouter is used deliberately: GitHub Pages cannot rewrite unknown paths to
 * index.html, so BrowserRouter deep links would 404 on refresh. Hash URLs
 * (…/visionlab/#/learn/adc) work for direct navigation, refresh and any
 * repository subpath with no server configuration.
 */
const LearnIndex = lazy(() => import('@/pages/LearnIndex'));
const ModulePage = lazy(() => import('@/pages/ModulePage'));
const CalculatorsIndex = lazy(() => import('@/pages/CalculatorsIndex'));
const CalculatorPage = lazy(() => import('@/pages/CalculatorPage'));
const SimulationsIndex = lazy(() => import('@/pages/SimulationsIndex'));
const SimulationPage = lazy(() => import('@/pages/SimulationPage'));
const Playground = lazy(() => import('@/pages/Playground'));
const Formulas = lazy(() => import('@/pages/Formulas'));
const Troubleshooting = lazy(() => import('@/pages/Troubleshooting'));
const KnowledgeGraph = lazy(() => import('@/pages/KnowledgeGraph'));
const Glossary = lazy(() => import('@/pages/Glossary'));
const Quiz = lazy(() => import('@/pages/Quiz'));
const Flashcards = lazy(() => import('@/pages/Flashcards'));
const Revision = lazy(() => import('@/pages/Revision'));
const Exercises = lazy(() => import('@/pages/Exercises'));
const Notebook = lazy(() => import('@/pages/Notebook'));
const Settings = lazy(() => import('@/pages/Settings'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!pathname.startsWith('/learn/')) window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <AppLayout>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/learn" element={<LearnIndex />} />
            <Route path="/learn/:slug" element={<ModulePage />} />
            <Route path="/calculators" element={<CalculatorsIndex />} />
            <Route path="/calculators/:id" element={<CalculatorPage />} />
            <Route path="/simulations" element={<SimulationsIndex />} />
            <Route path="/simulations/:id" element={<SimulationPage />} />
            <Route path="/playground" element={<Playground />} />
            <Route path="/formulas" element={<Formulas />} />
            <Route path="/troubleshooting" element={<Troubleshooting />} />
            <Route path="/graph" element={<KnowledgeGraph />} />
            <Route path="/glossary" element={<Glossary />} />
            <Route path="/practice/quiz" element={<Quiz />} />
            <Route path="/practice/flashcards" element={<Flashcards />} />
            <Route path="/practice/revision" element={<Revision />} />
            <Route path="/practice/exercises" element={<Exercises />} />
            <Route path="/notes" element={<Notebook />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </AppLayout>
    </HashRouter>
  );
}
