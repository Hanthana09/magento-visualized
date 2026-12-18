import { Link } from 'react-router-dom';
import { glossary, type GlossaryTerm } from '../reference/glossary';

const byMatch = new Map<string, GlossaryTerm>();
for (const t of glossary) for (const m of t.match) byMatch.set(m.toLowerCase(), t);

/** The glossary term an inline `code` or **bold** span links to, if any. */
function glossaryTermFor(span: string): GlossaryTerm | undefined {
  return byMatch.get(span.toLowerCase());
}

const SPAN = /(`[^`]+`|\*\*[^*]+\*\*)/g;
const unwrap = (p: string) => (p.startsWith('`') ? p.slice(1, -1) : p.slice(2, -2));

/** Slugs of the glossary terms named by `code` or **bold** spans in a text, in order. */
export function termsIn(text: string): string[] {
  return (text.match(SPAN) ?? []).flatMap((p) => glossaryTermFor(unwrap(p))?.slug ?? []);
}

/**
 * Minimal inline formatter: `code` and **bold**. With `glossaryLinks`, spans that name a
 * glossary term link to the Reference tab, once per term and skipping slugs in `skip`.
 */
export function RichText({ text, glossaryLinks, skip }: { text: string; glossaryLinks?: boolean; skip?: Set<string> }) {
  const parts = text.split(SPAN).filter(Boolean);
  const linked = new Set(skip);
  return (
    <>
      {parts.map((p, i) => {
        const isCode = p.startsWith('`');
        const isBold = p.startsWith('**');
        if (!isCode && !isBold) return <span key={i}>{p}</span>;
        const inner = unwrap(p);
        const node = isCode ? <code>{inner}</code> : <strong>{inner}</strong>;
        const term = glossaryLinks ? glossaryTermFor(inner) : undefined;
        if (!term || linked.has(term.slug)) return <span key={i}>{node}</span>;
        linked.add(term.slug);
        return (
          <Link key={i} to={`/reference/${term.slug}`} className="term" title={`${term.term}: ${term.def}`}>
            {node}
          </Link>
        );
      })}
    </>
  );
}
