import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { curriculum } from '../curriculum';
import { lessons } from '../lessons';
import { useProgress } from '../progress';
import { quizzes, type Question } from './quizzes';

const order = curriculum.flatMap((c) => c.lessons.map((l) => l.id)).filter((id) => lessons[id] && quizzes[id]);

/** The Exercises tab: a quiz index, or one lesson's quiz. */
export function Exercises() {
  const { lessonId } = useParams();
  return (
    <div className="exercises">
      {lessonId && lessons[lessonId] && quizzes[lessonId] ? <Quiz key={lessonId} id={lessonId} /> : <QuizIndex />}
    </div>
  );
}

function QuizIndex() {
  const { quiz, completed } = useProgress();
  return (
    <>
      <header className="ex-head">
        <h1>Exercises</h1>
        <p>A short quiz for every lesson. Each answer comes with an explanation and a link back to the step that teaches it.</p>
      </header>
      {curriculum.map((ch) => {
        const ids = ch.lessons.map((l) => l.id).filter((id) => order.includes(id));
        if (!ids.length) return null;
        const passed = ids.filter((id) => quiz[id] && quiz[id].score === quiz[id].total).length;
        return (
          <section key={ch.id} className="ex-chapter">
            <h2>
              {ch.title}
              <span>
                {passed}/{ids.length} perfect
              </span>
            </h2>
            <div className="ex-grid">
              {ids.map((id) => {
                const s = quiz[id];
                return (
                  <Link key={id} to={`/exercises/${id}`} className="ex-card">
                    <strong>{lessons[id].title}</strong>
                    <span>
                      {quizzes[id].length} questions
                      {completed.includes(id) ? ' · lesson done' : ''}
                    </span>
                    {s && (
                      <em className={s.score === s.total ? 'perfect' : ''}>
                        Best {s.score}/{s.total}
                      </em>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

function Quiz({ id }: { id: string }) {
  const lesson = lessons[id];
  const questions = quizzes[id];
  const { saveQuiz } = useProgress();
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const answered = picked.filter((p) => p !== null).length;
  const score = picked.filter((p, i) => p === questions[i].answer).length;
  const done = answered === questions.length;
  const next = order[order.indexOf(id) + 1];

  const choose = (qi: number, oi: number) => {
    if (picked[qi] !== null) return;
    const nextPicked = picked.map((p, i) => (i === qi ? oi : p));
    setPicked(nextPicked);
    if (nextPicked.every((p) => p !== null)) {
      saveQuiz(id, { score: nextPicked.filter((p, i) => p === questions[i].answer).length, total: questions.length });
    }
  };

  return (
    <>
      <header className="ex-head">
        <Link to="/exercises" className="ex-back">
          ← All exercises
        </Link>
        <h1>{lesson.title}</h1>
        <p>
          {questions.length} questions · <Link to={`/${id}/1`}>open the lesson</Link>
        </p>
      </header>
      <ol className="quiz">
        {questions.map((q, qi) => (
          <QuestionCard key={q.q} q={q} n={qi + 1} lessonId={id} picked={picked[qi]} onPick={(oi) => choose(qi, oi)} />
        ))}
      </ol>
      <div className="quiz-foot card" aria-live="polite">
        {done ? (
          <>
            <strong>
              You scored {score}/{questions.length}
              {score === questions.length ? '. Perfect!' : '.'}
            </strong>
            <div className="quiz-actions">
              <button className="btn" onClick={() => setPicked(questions.map(() => null))}>
                Try again
              </button>
              {next && (
                <Link className="btn primary" to={`/exercises/${next}`}>
                  Next quiz: {lessons[next].title} →
                </Link>
              )}
            </div>
          </>
        ) : (
          <span>
            {answered}/{questions.length} answered
          </span>
        )}
      </div>
    </>
  );
}

function QuestionCard({
  q,
  n,
  lessonId,
  picked,
  onPick,
}: {
  q: Question;
  n: number;
  lessonId: string;
  picked: number | null;
  onPick: (i: number) => void;
}) {
  const answered = picked !== null;
  const why = useRef<HTMLParagraphElement>(null);
  const wasAnswered = useRef(answered);
  // Focus the explanation when this question is answered: the option buttons become
  // disabled, so focus would otherwise drop to the page.
  useEffect(() => {
    if (answered && !wasAnswered.current) why.current?.focus();
    wasAnswered.current = answered;
  }, [answered]);
  return (
    <li className="card question">
      <p className="q">
        <span>{n}.</span> {q.q}
      </p>
      <div className="options" role="group" aria-label={`Question ${n}`}>
        {q.options.map((o, i) => {
          const state = !answered ? '' : i === q.answer ? 'right' : i === picked ? 'wrong' : 'dim';
          return (
            <button key={o} className={`option ${state}`} disabled={answered} onClick={() => onPick(i)}>
              {o}
              {answered && i === q.answer && <span className="sr-only"> (correct answer)</span>}
              {answered && i === picked && i !== q.answer && <span className="sr-only"> (your answer)</span>}
            </button>
          );
        })}
      </div>
      {answered && (
        <p className={`why ${picked === q.answer ? 'right' : 'wrong'}`} tabIndex={-1} ref={why}>
          <strong>{picked === q.answer ? 'Correct.' : 'Not quite.'}</strong> {q.why}{' '}
          <Link to={`/${lessonId}/${q.step}`}>Review step {q.step} →</Link>
        </p>
      )}
    </li>
  );
}
