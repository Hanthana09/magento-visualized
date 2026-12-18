import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { lessons } from '../lessons';
import { curriculum } from '../curriculum';
import { RichText, termsIn } from './RichText';
import { CodePanel } from './CodePanel';
import { useMediaQuery } from './useMediaQuery';
import type { Step } from '../types';
import { useProgress } from '../progress';
import { quizzes } from '../exercises/quizzes';
import { reportErrorUrl } from '../site';

/** Autoplay dwell time: enough to read the step, within 5 to 14 seconds. */
function dwellMs(step: Step<unknown>): number {
  const words = step.body.join(' ').split(/\s+/).length;
  return Math.min(Math.max(2500 + words * 220, 5000), 14000);
}

export function LessonView() {
  const { markDone, setLast } = useProgress();
  const { lessonId = '', step: stepParam = '1' } = useParams();
  const navigate = useNavigate();
  const lesson = lessons[lessonId];
  const compact = useMediaQuery('(max-width: 640px)');
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState(false);

  const total = lesson?.steps.length ?? 0;
  const parsed = parseInt(stepParam, 10);
  const stepNo = Number.isFinite(parsed) ? Math.min(Math.max(parsed, 1), Math.max(total, 1)) : 1;

  const go = useCallback(
    (n: number) => {
      if (!lesson) return;
      navigate(`/${lesson.id}/${Math.min(Math.max(n, 1), total)}`);
    },
    [lesson, navigate, total],
  );

  useEffect(() => {
    if (!lesson) return;
    setLast(lesson.id, stepNo);
    if (stepNo === total) markDone(lesson.id);
  }, [lesson, stepNo, total, markDone, setLast]);

  const togglePlay = useCallback(() => {
    if (playing) return setPlaying(false);
    if (stepNo === total) go(1); // replay from the start
    setPlaying(true);
  }, [playing, stepNo, total, go]);

  // Stop autoplay when switching lessons.
  useEffect(() => setPlaying(false), [lessonId]);
  useEffect(() => setCopied(false), [lessonId, stepNo]);

  /** Copies the lesson's share page URL (/l/<id>/), which has its own link preview. */
  const copyLink = useCallback(() => {
    if (!lesson) return;
    const url = `${window.location.origin}/l/${lesson.id}/${stepNo > 1 ? `?step=${stepNo}` : ''}`;
    navigator.clipboard?.writeText(url).then(
      () => setCopied(true),
      () => window.prompt('Copy this link', url),
    );
  }, [lesson, stepNo]);

  // Autoplay only navigates; the scene still animates from the step's declared state.
  useEffect(() => {
    if (!playing || !lesson) return;
    if (stepNo >= total) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => go(stepNo + 1), dwellMs(lesson.steps[stepNo - 1]));
    return () => window.clearTimeout(t);
  }, [playing, lesson, stepNo, total, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === ' ') {
        e.preventDefault(); // also stops a focused button from being "clicked" by Space
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        go(stepNo + 1);
      } else if (e.key === 'ArrowLeft') {
        go(stepNo - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, stepNo, togglePlay]);

  if (!lesson) return <Navigate to="/layered-architecture/1" replace />;

  const step = lesson.steps[stepNo - 1];
  const { Scene } = lesson;

  const chapter = curriculum.find((c) => c.lessons.some((l) => l.id === lesson.id));
  const lessonIndex = curriculum.flatMap((c) => c.lessons).findIndex((l) => l.id === lesson.id) + 1;
  const totalLessons = curriculum.reduce((n, c) => n + c.lessons.length, 0);

  // A "You'll learn" item is ticked once its step has been reached.
  const learned = lesson.learn.map((_, i) => {
    const at = lesson.steps.findIndex((s) => s.learn === i);
    return at !== -1 && stepNo - 1 >= at;
  });
  const learnedCount = learned.filter(Boolean).length;
  // Glossary terms link once per step: each paragraph skips terms linked earlier.
  const skips = step.body.map((_, i) => new Set(step.body.slice(0, i).flatMap(termsIn)));

  return (
    <div className="lesson">
      <div className="lesson-main">
        <header className="lesson-head">
          <h1>{lesson.title}</h1>
          <p>{lesson.summary}</p>
        </header>
        <div className="stage">
          <figure className={`scene-wrap ${compact ? 'compact' : ''}`} aria-label={`Diagram for step ${stepNo}: ${step.title}`}>
            <Scene state={step.scene} compact={compact} />
          </figure>
          {step.code && <CodePanel {...step.code} />}
        </div>
      </div>

      <aside className="panel" aria-label="Step">
        <p className="sr-only" aria-live="polite">
          Step {stepNo} of {total}: {step.title}
        </p>
        <section className="card step-card">
          <div className="step-meta">
            <span>
              Step {stepNo} of {total}
            </span>
            <span className="tag">{step.kind}</span>
          </div>
          <h2>{step.title}</h2>
          {step.body.map((p, i) => (
            <p key={i}>
              <RichText text={p} glossaryLinks skip={skips[i]} />
            </p>
          ))}
          {stepNo === total && quizzes[lesson.id] && (
            <Link className="btn primary quiz-link" to={`/exercises/${lesson.id}`}>
              Test yourself: {quizzes[lesson.id].length}-question quiz →
            </Link>
          )}
          {step.stat && (
            <div className="stat">
              <b>{step.stat.value}</b>
              <span>{step.stat.label}</span>
            </div>
          )}
          <div className="step-links">
            <button type="button" className="link-btn" onClick={copyLink}>
              {copied ? 'Link copied ✓' : 'Copy link'}
            </button>
            <a href={reportErrorUrl(lesson.id, lesson.title, stepNo, step.title)} target="_blank" rel="noopener noreferrer">
              Report an error
            </a>
          </div>
        </section>

        <section className="card learn-card">
          <div className="step-meta">
            <span>You’ll learn</span>
            <span>
              {learnedCount}/{lesson.learn.length}
            </span>
          </div>
          <ul>
            {lesson.learn.map((item, i) => (
              <li key={item} className={learned[i] ? 'done' : ''}>
                <span className="check">{learned[i] ? '✓' : ''}</span>
                {item}
              </li>
            ))}
          </ul>
        </section>
      </aside>

      <footer className="bottom-bar">
        <div className="lesson-id">
          <small>
            Lesson {lessonIndex} of {totalLessons} · {lesson.minutes} min
            {chapter ? ` · ${chapter.title.replace(/^\d+\.\s*/, '')}` : ''}
          </small>
          <strong>{lesson.title}</strong>
        </div>
        <span className="step-count" aria-hidden="true">
          {stepNo}/{total}
        </span>
        <nav className="pills" aria-label="Steps">
          {lesson.steps.map((s, i) => (
            <button
              key={s.title}
              className={`pill ${i + 1 === stepNo ? 'on' : ''}`}
              onClick={() => go(i + 1)}
              title={s.title}
              aria-label={`Step ${i + 1}: ${s.title}`}
              aria-current={i + 1 === stepNo ? 'step' : undefined}
            >
              {i + 1 === stepNo ? s.title : i + 1}
            </button>
          ))}
        </nav>
        <div className="nav-buttons">
          <button
            className={`btn play ${playing ? 'on' : ''}`}
            onClick={togglePlay}
            aria-pressed={playing}
            aria-label={playing ? 'Pause autoplay (Space)' : 'Autoplay (Space)'}
            title={playing ? 'Pause (Space)' : 'Autoplay (Space)'}
          >
            {playing ? '❚❚' : '▶'}
            {playing && (
              <span
                key={stepNo}
                className="play-progress"
                style={{ animationDuration: `${dwellMs(step)}ms` }}
              />
            )}
          </button>
          <button className="btn" onClick={() => go(stepNo - 1)} disabled={stepNo === 1} aria-label="Previous step">
            ← <span className="btn-text">Previous</span>
          </button>
          <button className="btn primary" onClick={() => go(stepNo + 1)} disabled={stepNo === total} aria-label="Next step">
            <span className="btn-text">Next</span> →
          </button>
        </div>
      </footer>
    </div>
  );
}
