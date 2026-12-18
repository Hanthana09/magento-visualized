import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { LessonView } from './components/LessonView';
import { PrimitivesGallery } from './components/PrimitivesGallery';
import { PlaygroundShell } from './playground/PlaygroundShell';
import { useProgress } from './progress';

export default function App() {
  const { completed, markDone } = useProgress();
  const onPlayground = useLocation().pathname.startsWith('/playground');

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
          <NavLink to="/" className={`tab ${onPlayground ? '' : 'current'}`}>
            Tutorials
          </NavLink>
          <NavLink to="/playground" className={`tab ${onPlayground ? 'current' : ''}`}>
            Playground
          </NavLink>
          <span className="tab disabled" title="Coming soon">Exercises</span>
          <span className="tab disabled" title="Coming soon">Reference</span>
        </nav>
      </header>
      <Sidebar completed={completed} />
      <main className="content">
        <Routes>
          <Route path="/" element={<Navigate to="/layered-architecture/1" replace />} />
          <Route path="/dev/primitives" element={<PrimitivesGallery />} />
          <Route path="/playground/*" element={<PlaygroundShell />} />
          <Route path="/:lessonId/:step" element={<LessonView onComplete={markDone} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
