import { useCallback, useEffect, useState } from 'react';

const KEY = 'magento-visualized:completed';

function load(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

/** Tiny localStorage-backed progress store (no external state lib needed). */
export function useProgress() {
  const [completed, setCompleted] = useState<string[]>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(completed));
    } catch {
      /* storage may be unavailable; progress is just not persisted */
    }
  }, [completed]);

  const markDone = useCallback((id: string) => {
    setCompleted((c) => (c.includes(id) ? c : [...c, id]));
  }, []);

  return { completed, markDone };
}
