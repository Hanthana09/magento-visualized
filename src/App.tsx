import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { LessonView } from './components/LessonView';
import { PrimitivesGallery } from './components/PrimitivesGallery';
import { SearchPalette } from './components/SearchPalette';
import { PlaygroundShell } from './playground/PlaygroundShell';
import { Exercises } from './exercises/Exercises';
import { Reference } from './reference/Reference';
import { lessons } from './lessons';
import { useProgress } from './progress';

const sections = ['playground', 'exercises', 'reference'] as const;

/** "/" resumes at the last lesson and step visited, or starts the course. */
function Resume() {
  const { last } = useProgress();
  const ok = last && lessons[last.lesson] && last.step >= 1 && last.step <= lessons[last.lesson].steps.length;
  return <Navigate to={ok ? `/${last.lesson}/${last.step}` : '/layered-architecture/1'} replace />;
}

export default function App() {
  const first = useLocation().pathname.split('/')[1];
  const section = sections.find((s) => s === first) ?? 'tutorials';
  const tab = (to: string, id: string, label: string) => (
    <NavLink to={to} className={`tab ${section === id ? 'current' : ''}`}>
      {label}
    </NavLink>
  );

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
          {tab('/', 'tutorials', 'Tutorials')}
          {tab('/playground', 'playground', 'Playground')}
          {tab('/exercises', 'exercises', 'Exercises')}
          {tab('/reference', 'reference', 'Reference')}
        </nav>
        <SearchPalette />
      </header>
      <Sidebar />
      <main className="content">
        <Routes>
          <Route path="/" element={<Resume />} />
          <Route path="/dev/primitives" element={<PrimitivesGallery />} />
          <Route path="/playground/*" element={<PlaygroundShell />} />
          <Route path="/exercises/:lessonId?" element={<Exercises />} />
          <Route path="/reference/:slug?" element={<Reference />} />
          <Route path="/:lessonId/:step" element={<LessonView />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
