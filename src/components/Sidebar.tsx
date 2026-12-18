import { Link, useLocation } from 'react-router-dom';
import { curriculum } from '../curriculum';
import { lessons } from '../lessons';
import { useProgress } from '../progress';
import { SITE } from '../site';

export function Sidebar() {
  const { completed, last, quiz } = useProgress();
  const total = curriculum.reduce((n, c) => n + c.lessons.length, 0);
  const done = curriculum.flatMap((c) => c.lessons).filter((l) => completed.includes(l.id)).length;
  const resume = last && lessons[last.lesson] ? last : null;
  // Current on every step of the lesson, not only on /<id>/1 (which is all NavLink would match).
  const currentId = useLocation().pathname.split('/')[1];

  return (
    <aside className="sidebar" id="course-menu" aria-label="Course">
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
                  <Link
                    key={l.id}
                    to={`/${l.id}/1`}
                    className={`lesson-link ${l.id === currentId ? 'current' : ''}`}
                    aria-current={l.id === currentId ? 'page' : undefined}
                  >
                    <span className={`dot ${isDone ? 'done' : ''}`} />
                    {l.title}
                    {q && (
                      <em className={`quiz-badge ${q.score === q.total ? 'perfect' : ''}`} title="Best quiz score">
                        {q.score}/{q.total}
                      </em>
                    )}
                  </Link>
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
        <p className="legal">
          <span className="author">Built by {SITE.author}.</span>{' '}
          Independent course, checked against Magento Open Source {SITE.magentoVersion}. {SITE.disclaimer}{' '}
          {SITE.attribution}{' '}
          <a href={SITE.repo} target="_blank" rel="noopener noreferrer">
            Source and license
          </a>
        </p>
      </div>
    </aside>
  );
}
