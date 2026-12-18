import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const KEYS = {
  completed: 'magento-visualized:completed',
  last: 'magento-visualized:last',
  quiz: 'magento-visualized:quiz',
};

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage may be unavailable; progress is just not persisted */
  }
}

type LastPosition = { lesson: string; step: number };
type QuizScore = { score: number; total: number };

type Progress = {
  completed: string[];
  markDone: (id: string) => void;
  last: LastPosition | null;
  setLast: (lesson: string, step: number) => void;
  quiz: Record<string, QuizScore>;
  saveQuiz: (lesson: string, score: QuizScore) => void;
};

const ProgressContext = createContext<Progress | null>(null);

/** localStorage-backed progress: completed lessons, last position (for resume) and quiz scores. */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const [completed, setCompleted] = useState<string[]>(() => load(KEYS.completed, []));
  const [last, setLastState] = useState<LastPosition | null>(() => load(KEYS.last, null));
  const [quiz, setQuiz] = useState<Record<string, QuizScore>>(() => load(KEYS.quiz, {}));

  useEffect(() => save(KEYS.completed, completed), [completed]);
  useEffect(() => save(KEYS.last, last), [last]);
  useEffect(() => save(KEYS.quiz, quiz), [quiz]);

  const markDone = useCallback((id: string) => {
    setCompleted((c) => (c.includes(id) ? c : [...c, id]));
  }, []);
  const setLast = useCallback((lesson: string, step: number) => {
    setLastState((p) => (p && p.lesson === lesson && p.step === step ? p : { lesson, step }));
  }, []);
  const saveQuiz = useCallback((lesson: string, score: QuizScore) => {
    // Keep the best score.
    setQuiz((q) => (q[lesson] && q[lesson].score >= score.score ? q : { ...q, [lesson]: score }));
  }, []);

  const value = useMemo(
    () => ({ completed, markDone, last, setLast, quiz, saveQuiz }),
    [completed, markDone, last, setLast, quiz, saveQuiz],
  );
  return createElement(ProgressContext.Provider, { value }, children);
}

export function useProgress(): Progress {
  const p = useContext(ProgressContext);
  if (!p) throw new Error('useProgress() needs <ProgressProvider>');
  return p;
}
