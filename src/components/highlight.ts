import type { HighlighterCore, ThemedToken } from 'shiki/core';
import type { CodeLang } from '../types';

const THEME = 'vitesse-dark';

/** PHTML is HTML with embedded PHP; Shiki's PHP grammar handles both. */
const grammar: Record<CodeLang, string> = { php: 'php', phtml: 'php', xml: 'xml', js: 'javascript', sql: 'sql' };

let highlighter: Promise<HighlighterCore> | null = null;

/** Loads Shiki once, lazily, so it stays out of the initial bundle. */
function load(): Promise<HighlighterCore> {
  highlighter ??= (async () => {
    const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] = await Promise.all([
      import('shiki/core'),
      import('shiki/engine/javascript'),
    ]);
    return createHighlighterCore({
      themes: [import('@shikijs/themes/vitesse-dark')],
      langs: [import('@shikijs/langs/php'), import('@shikijs/langs/xml'), import('@shikijs/langs/javascript'), import('@shikijs/langs/sql')],
      engine: createJavaScriptRegexEngine(),
    });
  })();
  return highlighter;
}

export type TokenLine = Pick<ThemedToken, 'content' | 'color'>[];

export async function tokenize(snippet: string, lang: CodeLang): Promise<TokenLine[]> {
  const h = await load();
  return h.codeToTokens(snippet, { lang: grammar[lang], theme: THEME }).tokens;
}
