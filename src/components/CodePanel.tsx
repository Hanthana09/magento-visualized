import { useEffect, useState } from 'react';
import type { CodeSnippet } from '../types';
import { tokenize, type TokenLine } from './highlight';

export function CodePanel({ file, lang, snippet, focus = [] }: CodeSnippet) {
  const [tokens, setTokens] = useState<{ key: string; lines: TokenLine[] } | null>(null);
  const key = lang + '\n' + snippet;

  useEffect(() => {
    let live = true;
    tokenize(snippet, lang)
      .then((lines) => live && setTokens({ key, lines }))
      .catch(() => {
        /* highlighting is decorative: keep the plain text on failure */
      });
    return () => {
      live = false;
    };
  }, [key, snippet, lang]);

  // Plain lines until the highlighter has loaded (or if it failed).
  const lines: TokenLine[] =
    tokens?.key === key ? tokens.lines : snippet.split('\n').map((content) => [{ content }]);
  const hasFocus = focus.length > 0;

  return (
    <div className="code-panel">
      <div className="code-file">
        <span>{file}</span>
        <span className="code-lang">{lang}</span>
      </div>
      {/* Focusable so keyboard users can scroll long lines. */}
      <pre tabIndex={0} aria-label={`Code: ${file}`}>
        {lines.map((line, i) => {
          const focused = focus.includes(i + 1);
          const cls = hasFocus ? (focused ? 'code-line focus' : 'code-line dim') : 'code-line';
          return (
            <div key={i} className={cls}>
              <span className="ln">{i + 1}</span>
              <span>
                {line.length === 0
                  ? ' '
                  : line.map((t, j) => (
                      <span key={j} style={t.color ? { color: t.color } : undefined}>
                        {t.content}
                      </span>
                    ))}
              </span>
            </div>
          );
        })}
      </pre>
    </div>
  );
}
