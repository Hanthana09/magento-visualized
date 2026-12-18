import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { lessons } from '../lessons';
import { cheatSheet, glossary } from './glossary';

const sorted = [...glossary].sort((a, b) => a.term.localeCompare(b.term));

/** The Reference tab: glossary (deep-linkable as /reference/<slug>) and cheat sheet. */
export function Reference() {
  const { slug } = useParams();
  const [filter, setFilter] = useState('');

  useEffect(() => {
    if (slug) document.getElementById(`term-${slug}`)?.scrollIntoView({ block: 'center' });
  }, [slug]);

  const f = filter.trim().toLowerCase();
  const terms = f ? sorted.filter((t) => `${t.term} ${t.def}`.toLowerCase().includes(f)) : sorted;

  return (
    <div className="reference">
      <header className="ex-head">
        <h1>Reference</h1>
        <p>Key terms, files, classes and commands, each linked to the lesson that explains it.</p>
      </header>

      <section className="ref-section">
        <div className="ref-bar">
          <h2>Glossary</h2>
          <input
            type="search"
            placeholder="Filter terms…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter glossary terms"
          />
        </div>
        <dl className="glossary">
          {terms.map((t) => (
            <div key={t.slug} id={`term-${t.slug}`} className={`term-row ${t.slug === slug ? 'on' : ''}`}>
              <dt>{t.term}</dt>
              <dd>
                {t.def}{' '}
                <Link to={`/${t.lesson}/${t.step}`}>
                  {lessons[t.lesson]?.title}, step {t.step} →
                </Link>
              </dd>
            </div>
          ))}
          {!terms.length && <p className="muted">No term matches “{filter}”.</p>}
        </dl>
      </section>

      <section className="ref-section">
        <h2>Cheat sheet</h2>
        {cheatSheet.map((g) => (
          <div key={g.group} className="cheat">
            <h3>{g.group}</h3>
            <table>
              <tbody>
                {g.rows.map((r) => (
                  <tr key={r.name}>
                    <td>
                      <code>{r.name}</code>
                    </td>
                    <td>{r.what}</td>
                    <td>
                      <Link to={`/${r.lesson}/1`}>{lessons[r.lesson]?.title}</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </section>
    </div>
  );
}
