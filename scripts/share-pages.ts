/**
 * Runs after `vite build`. The app uses hash routes, which crawlers and link previews
 * ignore, so this writes one static landing page per lesson at /l/<id>/ with its own
 * title, description and Open Graph tags, plus sitemap.xml and robots.txt.
 *
 * Absolute URLs (canonical, og:url, og:image, sitemap) need the site's origin: set
 * SITE_URL, or on Vercel it falls back to VERCEL_PROJECT_PRODUCTION_URL.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { curriculum } from '../src/curriculum';
import { lessons } from '../src/lessons';
import { SITE } from '../src/site';

const DIST = 'dist';
const origin = (
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')
).replace(/\/$/, '');
if (!origin) console.warn('share-pages: SITE_URL not set; skipping absolute URLs and sitemap.xml');

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Lesson text uses `code` and **bold**; keep the words, drop the markers (escaped first). */
const inline = (s: string) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const plain = (s: string) => s.replace(/[`*]/g, '');

function meta(title: string, description: string, path: string): string {
  const url = origin ? `${origin}${path}` : '';
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    url && `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${SITE.name}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    url && `<meta property="og:url" content="${url}" />`,
    origin && `<meta property="og:image" content="${origin}/og.png" />`,
    origin && `<meta property="og:image:width" content="1200" />`,
    origin && `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ]
    .filter(Boolean)
    .join('\n    ');
}

const order = curriculum.flatMap((c) => c.lessons.map((l) => ({ ...l, chapter: c.title }))).filter((l) => lessons[l.id]);

function lessonPage(id: string, chapter: string): string {
  const l = lessons[id];
  const title = `${l.title} · ${SITE.name}`;
  const description = plain(l.summary);
  const app = `/#/${id}/1`;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#17120f" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    ${meta(title, description, `/l/${id}/`)}
    <script>
      // A link copied from a step (?step=N) opens that step directly.
      var s = parseInt(new URLSearchParams(location.search).get('step') || '', 10);
      if (s > 0) location.replace('/#/${id}/' + s);
    </script>
    <style>
      body { margin: 0; background: #17120f; color: #f1e8e1; font: 15px/1.6 Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
      main { max-width: 720px; margin: 0 auto; padding: 40px 20px 60px; }
      a { color: #e8814d; }
      .crumb { color: #a8998d; font-size: 13px; }
      h1 { font-size: 30px; line-height: 1.2; margin: 6px 0 10px; }
      h2 { font-size: 16px; margin: 28px 0 8px; }
      p.lead { color: #dccfc5; font-size: 16px; }
      code { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 0.9em; color: #f6c9ad; background: #00000040; padding: 1px 5px; border-radius: 4px; }
      .start { display: inline-block; margin: 14px 0 4px; padding: 11px 18px; border-radius: 9px; background: #e8814d; color: #1b0f08; font-weight: 700; text-decoration: none; }
      ol, ul { padding-left: 22px; } li { margin: 4px 0; }
      footer { margin-top: 36px; color: #a8998d; font-size: 13px; }
    </style>
  </head>
  <body>
    <main>
      <div class="crumb"><a href="/">${SITE.name}</a> · ${esc(chapter.replace(/^\d+\.\s*/, ''))} · ${l.minutes} min</div>
      <h1>${esc(l.title)}</h1>
      <p class="lead">${inline(l.summary)}</p>
      <a class="start" href="${app}">Start the animated lesson →</a>
      <h2>You’ll learn</h2>
      <ul>
        ${l.learn.map((x) => `<li>${inline(x)}</li>`).join('\n        ')}
      </ul>
      <h2>Steps</h2>
      <ol>
        ${l.steps.map((s, i) => `<li><a href="/#/${id}/${i + 1}">${inline(s.title)}</a></li>`).join('\n        ')}
      </ol>
      <footer>Built by ${SITE.author}.<br />Checked against Magento Open Source ${SITE.magentoVersion}.<br />${SITE.disclaimer}<br />${SITE.attribution}</footer>
    </main>
  </body>
</html>
`;
}

for (const { id, chapter } of order) {
  const dir = join(DIST, 'l', id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), lessonPage(id, chapter));
}

// The app shell gets the same tags, for links to the site itself.
const indexPath = join(DIST, 'index.html');
const index = readFileSync(indexPath, 'utf8').replace(
  /<title>[\s\S]*?<meta name="description"[^>]*\/>/,
  meta(`${SITE.name}: ${SITE.tagline}`, SITE.description, '/'),
);
writeFileSync(indexPath, index);

const today = new Date().toISOString().slice(0, 10);
if (origin) {
  const urls = ['/', ...order.map((l) => `/l/${l.id}/`)];
  writeFileSync(
    join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${origin}${u}</loc><lastmod>${today}</lastmod></url>`)
      .join('\n')}\n</urlset>\n`,
  );
}
writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n${origin ? `Sitemap: ${origin}/sitemap.xml\n` : ''}`);

console.log(`share-pages: ${order.length} lesson pages${origin ? `, sitemap for ${origin}` : ''}`);
