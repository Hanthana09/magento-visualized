/**
 * npm run og-image: renders public/og.png (1200 × 630), the link-preview image.
 * Run it by hand after changing the course size or tagline; the PNG is committed.
 */
import { chromium } from '@playwright/test';
import { curriculum } from '../src/curriculum';
import { lessons } from '../src/lessons';
import { SITE } from '../src/site';

const count = curriculum.flatMap((c) => c.lessons).filter((l) => lessons[l.id]).length;
const node = (x: number, y: number, label: string, on = false) =>
  `<g><rect x="${x - 95}" y="${y - 26}" width="190" height="52" rx="10" fill="${on ? '#4a2a19' : '#2a211c'}" stroke="${on ? '#e8814d' : '#4a3d34'}" stroke-width="2"/>` +
  `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="600" fill="#f1e8e1" font-family="ui-monospace,Menlo,monospace">${label}</text></g>`;
const edge = (x1: number, y1: number, x2: number, y2: number, on = false) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${on ? '#e8814d' : '#4a3d34'}" stroke-width="2.5" ${on ? 'stroke-dasharray="8 6"' : ''}/>`;

const html = `<!doctype html><html><body style="margin:0">
<div style="width:1200px;height:630px;box-sizing:border-box;padding:64px 72px;background:radial-gradient(ellipse at top right,#2a1d15,#17120f 60%);color:#f1e8e1;font-family:Inter,system-ui,sans-serif;position:relative;overflow:hidden">
  <div style="display:flex;align-items:center;gap:16px">
    <div style="width:56px;height:56px;border-radius:14px;background:#e8814d;color:#1b0f08;font-weight:800;font-size:32px;display:grid;place-items:center">E</div>
    <div style="font-size:30px;font-weight:700">${SITE.name}</div>
  </div>
  <div style="font-size:58px;font-weight:800;line-height:1.08;margin-top:54px;max-width:620px">Magento 2 architecture, animated.</div>
  <div style="font-size:24px;color:#a8998d;margin-top:22px;max-width:600px;line-height:1.4">${count} step-by-step lessons: request flow, DI, plugins, EAV, layout, caching and checkout.</div>
  <svg width="440" height="490" viewBox="0 0 440 490" style="position:absolute;right:48px;top:70px">
    ${edge(220, 56, 220, 109, true)}${edge(220, 161, 220, 214, true)}${edge(220, 266, 220, 319, true)}${edge(220, 371, 220, 424)}
    ${node(220, 30, 'pub/index.php', true)}${node(220, 135, 'Http::launch', true)}${node(220, 240, 'FrontController', true)}${node(220, 345, 'Router::match', true)}${node(220, 450, 'Action')}
    <circle cx="220" cy="397" r="13" fill="#e8814d" opacity=".35"/><circle cx="220" cy="397" r="7" fill="#fff3e9"/>
  </svg>
  <div style="position:absolute;left:72px;bottom:52px;font-size:18px;color:#a8998d">Checked against Magento Open Source ${SITE.magentoVersion}</div>
</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.screenshot({ path: 'public/og.png' });
await browser.close();
console.log('wrote public/og.png');
