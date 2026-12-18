import { Link, NavLink } from 'react-router-dom';
import { curriculum } from '../curriculum';
import { lessons } from '../lessons';
import { useProgress } from '../progress';

export function Sidebar() {
  const { completed, last, quiz } = useProgress();
  const total = curriculum.reduce((n, c) => n + c.lessons.length, 0);
  const done = curriculum.flatMap((c) => c.lessons).filter((l) => completed.includes(l.id)).length;
  const resume = last && lessons[last.lesson] ? last : null;

  return (
    <aside className="sidebar">
      <div className="sidebar-title">
        Course <span>{total} lessons</span>
      </div>
      {resume && (
        <Link className="resume" to={`/${resume.lesson}/${resume.step}`}>
          <small>Continue</small>
          <span>
            {lessons[resume.lesson].title} · step {resume.step}
          </span>
        </Link>
      )}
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
              <div
                className="chapter-bar"
                role="progressbar"
                aria-label={`${chapter.title} progress`}
                aria-valuemin={0}
                aria-valuemax={chapter.lessons.length}
                aria-valuenow={chapterDone}
              >
                <div style={{ width: `${(chapterDone / chapter.lessons.length) * 100}%` }} />
              </div>
              {chapter.lessons.map((l) => {
                const available = Boolean(lessons[l.id]);
                const isDone = completed.includes(l.id);
                const q = quiz[l.id];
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
                    {q && (
                      <em className={`quiz-badge ${q.score === q.total ? 'perfect' : ''}`} title="Best quiz score">
                        {q.score}/{q.total}
                      </em>
                    )}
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
