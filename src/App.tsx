import { Navigate, Route, Routes } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { LessonView } from './components/LessonView';
import { PrimitivesGallery } from './components/PrimitivesGallery';
import { useProgress } from './progress';

export default function App() {
  const { completed, markDone } = useProgress();

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">M</span>
          <div>
            <strong>Magento Visualized</strong>
            <small>Magento 2 architecture, animated</small>
          </div>
        </div>
        <nav className="tabs">
          <span className="tab current">Tutorials</span>
          <span className="tab disabled" title="Coming soon">Playground</span>
          <span className="tab disabled" title="Coming soon">Exercises</span>
          <span className="tab disabled" title="Coming soon">Reference</span>
        </nav>
      </header>
      <Sidebar completed={completed} />
      <main className="content">
        <Routes>
          <Route path="/" element={<Navigate to="/layered-architecture/1" replace />} />
          <Route path="/dev/primitives" element={<PrimitivesGallery />} />
          <Route path="/:lessonId/:step" element={<LessonView onComplete={markDone} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
