import { useEffect, useState } from 'react';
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
import { glossary } from './reference/glossary';
import { SITE } from './site';

const sections = ['playground', 'exercises', 'reference'] as const;

/** "/" resumes at the last lesson and step visited, or starts the course. */
function Resume() {
  const { last } = useProgress();
  const ok = last && lessons[last.lesson] && last.step >= 1 && last.step <= lessons[last.lesson].steps.length;
  return <Navigate to={ok ? `/${last.lesson}/${last.step}` : '/layered-architecture/1'} replace />;
}

/** The browser tab title for a route. */
function pageTitle(pathname: string): string {
  const [first, second] = pathname.split('/').slice(1);
  const lesson = lessons[first];
  let page = '';
  if (lesson) page = `${lesson.title} (step ${second})`;
  else if (first === 'playground') page = second === 'eav' ? 'EAV explorer' : 'Plugin chain playground';
  else if (first === 'exercises') page = lessons[second] ? `Quiz: ${lessons[second].title}` : 'Exercises';
  else if (first === 'reference') page = glossary.find((t) => t.slug === second)?.term ?? 'Reference';
  return page ? `${page} · ${SITE.name}` : `${SITE.name}: ${SITE.tagline}`;
}

export default function App() {
  const { pathname } = useLocation();
  const first = pathname.split('/')[1];
  const section = sections.find((s) => s === first) ?? 'tutorials';
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.title = pageTitle(pathname);
    setMenuOpen(false); // the mobile course menu closes on navigation
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    // Move focus into the drawer; Escape closes it and returns focus to the menu button.
    document.querySelector<HTMLElement>('#course-menu .lesson-link.current, #course-menu a')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenuOpen(false);
      document.querySelector<HTMLElement>('.menu-btn')?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);
  const tab = (to: string, id: string, label: string) => (
    <NavLink to={to} className={`tab ${section === id ? 'current' : ''}`}>
      {label}
    </NavLink>
  );

  return (
    <div className={`app ${menuOpen ? 'menu-open' : ''}`}>
      <a className="skip-link" href="#main" onClick={(e) => {
        e.preventDefault(); // a plain #main would be read as a route by the hash router
        document.getElementById('main')?.focus();
      }}>
        Skip to content
      </a>
      <header className="topbar">
        <button
          className="menu-btn"
          aria-label="Course menu"
          aria-expanded={menuOpen}
          aria-controls="course-menu"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span aria-hidden="true">☰</span>
        </button>
        <div className="brand">
          <span className="logo" aria-hidden="true">E</span>
          <div>
            <strong>{SITE.name}</strong>
            <small>{SITE.tagline}</small>
            <small className="brand-author">{SITE.author}</small>
          </div>
        </div>
        <nav className="tabs" aria-label="Sections">
          {tab('/', 'tutorials', 'Tutorials')}
          {tab('/playground', 'playground', 'Playground')}
          {tab('/exercises', 'exercises', 'Exercises')}
          {tab('/reference', 'reference', 'Reference')}
        </nav>
        <SearchPalette />
      </header>
      <Sidebar />
      {menuOpen && <div className="menu-scrim" onClick={() => setMenuOpen(false)} />}
      <main className="content" id="main" tabIndex={-1}>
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
