import { NavLink } from 'react-router-dom';
import { curriculum } from '../curriculum';
import { lessons } from '../lessons';

export function Sidebar({ completed }: { completed: string[] }) {
  const total = curriculum.reduce((n, c) => n + c.lessons.length, 0);
  const done = completed.length;

  return (
    <aside className="sidebar">
      <div className="sidebar-title">
        Course <span>{total} lessons</span>
      </div>
      <nav>
        {curriculum.map((chapter) => {
          const chapterDone = chapter.lessons.filter((l) => completed.includes(l.id)).length;
          return (
            <div key={chapter.id} className="chapter">
              <div className="chapter-title">
                {chapter.title}
                <span>
                  {chapterDone}/{chapter.lessons.length}
                </span>
              </div>
              {chapter.lessons.map((l) => {
                const available = Boolean(lessons[l.id]);
                const isDone = completed.includes(l.id);
                if (!available) {
                  return (
                    <div key={l.id} className="lesson-link disabled" title="Coming soon">
                      <span className="dot" />
                      {l.title}
                      <em>soon</em>
                    </div>
                  );
                }
                return (
                  <NavLink
                    key={l.id}
                    to={`/${l.id}/1`}
                    className={({ isActive }) => `lesson-link ${isActive ? 'current' : ''}`}
                  >
                    <span className={`dot ${isDone ? 'done' : ''}`} />
                    {l.title}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>
      <div className="progress">
        <div className="progress-label">
          Progress <span>{done} / {total}</span>
        </div>
        <div className="progress-bar">
          <div style={{ width: `${(done / total) * 100}%` }} />
        </div>
      </div>
    </aside>
  );
}
