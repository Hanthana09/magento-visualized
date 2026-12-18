import { Command } from 'cmdk';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { curriculum } from '../curriculum';
import { lessons } from '../lessons';
import { glossary } from '../reference/glossary';

type Entry = { key: string; group: 'Lessons' | 'Steps' | 'Glossary'; label: string; hint: string; to: string; keywords: string[] };

const plain = (s: string) => s.replace(/[`*]/g, '');

/**
 * Word search instead of cmdk's fuzzy default: every word must appear somewhere;
 * matches in the label rank above the hint, which rank above body text.
 */
function score(value: string, search: string, keywords?: string[]): number {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return 1;
  const label = value.toLowerCase();
  const body = (keywords ?? []).join(' ').toLowerCase();
  let total = 0;
  for (const w of words) {
    if (label.includes(w)) total += 3;
    else if (body.includes(w)) total += 1;
    else return 0;
  }
  return total / (3 * words.length);
}

function buildIndex(): Entry[] {
  const entries: Entry[] = [];
  for (const id of curriculum.flatMap((c) => c.lessons.map((l) => l.id))) {
    const l = lessons[id];
    if (!l) continue;
    entries.push({ key: `l:${id}`, group: 'Lessons', label: l.title, hint: `${l.steps.length} steps`, to: `/${id}/1`, keywords: [plain(l.summary)] });
    l.steps.forEach((s, i) =>
      entries.push({
        key: `s:${id}:${i}`,
        group: 'Steps',
        label: s.title,
        hint: `${l.title} · step ${i + 1}`,
        to: `/${id}/${i + 1}`,
        keywords: [l.title, ...s.body.map(plain)],
      }),
    );
  }
  for (const t of glossary)
    entries.push({ key: `g:${t.slug}`, group: 'Glossary', label: t.term, hint: 'Glossary', to: `/reference/${t.slug}`, keywords: [t.def] });
  return entries;
}

/** Ctrl+K / ⌘K search over lessons, steps and glossary terms. */
export function SearchPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const index = useMemo(buildIndex, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <>
      <button className="search-btn" onClick={() => setOpen(true)} aria-keyshortcuts="Control+K Meta+K">
        <span aria-hidden="true">⌕</span>
        <span className="search-label">Search</span>
        <kbd aria-hidden="true">Ctrl K</kbd>
      </button>
      <Command.Dialog open={open} onOpenChange={setOpen} label="Search lessons, steps and glossary" className="cmdk" filter={score}>
        <Command.Input placeholder="Search lessons, steps and terms…" />
        <Command.List>
          <Command.Empty>No results.</Command.Empty>
          {(['Lessons', 'Steps', 'Glossary'] as const).map((g) => (
            <Command.Group key={g} heading={g}>
              {index
                .filter((e) => e.group === g)
                .map((e) => (
                  <Command.Item key={e.key} value={`${e.label} · ${e.hint} · ${e.key}`} keywords={e.keywords} onSelect={() => go(e.to)}>
                    <span>{e.label}</span>
                    <small>{e.hint}</small>
                  </Command.Item>
                ))}
            </Command.Group>
          ))}
        </Command.List>
      </Command.Dialog>
    </>
  );
}
