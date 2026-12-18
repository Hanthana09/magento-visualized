# Progress

Pinned version: 2.4.7 (decided 2026-12-18). Verify against the official tag: `git clone --depth 1 --branch 2.4.7 --filter=blob:none --sparse https://github.com/magento/magento2.git` (the local m2-community install is 2.4.9, so don't use it as the source of truth)
Repo visibility: private until the MVP (decided 2026-12-18); found public on 2026-12-18 as Hanthana09/magento-visualized
Audience: developers coming from other stacks (Laravel, Symfony, Spring); skip PHP and web basics (decided 2026-12-18)
Name/domain: E-Com (decided 2026-12-18; tagline "Magento 2 architecture, animated"). Domain: not chosen yet; keep "magento" out of it
License: MIT for code, CC BY-SA 4.0 for content (Phase 8 default, 2026-12-18; change before launch if you prefer)
Analytics: none (Phase 8 default, 2026-12-18)

## Current phase
Phase 8: done except the launch itself (2026-12-18). Launch needs: the Vercel import (live URL), see docs/deploy.md. The repo is already public (Hanthana09/magento-visualized).

## Done
- Starter: engine, request-lifecycle lesson
- Phase 0 (2026-12-18):
  - Primitives `Group`, `Callout`, `Stack`, `Table` in `src/scene/primitives.tsx`; dev gallery at `#/dev/primitives`
  - Code panel: Shiki (lazy-loaded, JS regex engine), langs `php`, `xml`, `js`, `phtml`; per-step `focus` lines (others dimmed)
  - Autoplay: Space toggles, ▶ button with dwell progress; arrows step. Space no longer means "next"
  - Scenes get a `compact` prop (≤ 640 px); request-lifecycle has a two-column compact layout
  - Reduced motion: framer `MotionConfig reducedMotion="user"` plus CSS fallbacks
  - `npm run validate` (scripts/validate.ts) and `npm run test:smoke` (Playwright, desktop and 390 px projects, checks console errors and horizontal overflow)
  - GitHub Actions CI (`.github/workflows/ci.yml`), `vercel.json`

- Phase 2 (2026-12-18):
  - Lessons `object-manager`, `preferences-virtual-types`, `factories-proxies`, `plugins`, `events-observers`, `plugin-vs-observer`
  - `src/playground/pluginChain.ts`: port of `PluginListGenerator::inheritPlugins` + `Interceptor::___callPlugins`; checked by 5 hand-worked cases in `npm run validate`, which also checks the plugins lesson's trace table
  - Playground tab (`#/playground`): plugin-chain simulator with presets, sorted order, nesting levels, call trace, result and a di.xml preview; covered by the smoke test
  - The plugins lesson uses an invented `Vendor\Pricing\Calculator` example (labelled as such); real core code is shown for declarations and `BuiltinPlugin::aroundDispatch`

- Phase 3 (2026-12-18):
  - Lessons `service-contracts` (CMS blocks), `resource-models` (customer groups), `declarative-schema` (customer_group, Customer patches), `eav`
  - `src/playground/eavSql.ts`: model of the EAV and Catalog collection SQL (main query + UNION ALL values query, store-aware joins); 7 hand-worked cases in `npm run validate`
  - Playground v2: EAV explorer at `#/playground/eav` (store toggle, attribute select, filters, page size; SQL, items, value tables with the rows read); covered by the smoke test
  - Code panel gained SQL highlighting

- Phase 4 (2026-12-18):
  - Lessons `layout-xml`, `requirejs`, `ui-components`, `themes-hyva` (chapter 6 order changed to layout → RequireJS → UI Components → themes, since UI Components build on RequireJS)
  - Hyvä facts checked against the public github.com/hyva-themes repositories (OSL-3.0) on 2026-12-18; they are outside the pinned Magento version, so re-check them in the Phase 8 accuracy review
  - Playwright expect timeout raised to 10 s (intermittent timeouts with 20 local workers)

- Phase 5 (2026-12-18):
  - Lessons `scopes`, `indexers`, `caching`, `queues-cron`, `acl-admin`; chapter 7 complete
  - Config precedence in `scopes` follows `systemConfigSourceAggregated` (config.xml 10, DB 100, app/etc 1000) plus the `EnvironmentPlaceholder` preprocessor for `CONFIG__…` variables
  - `queues-cron` uses the Catalog mass attribute update (bulk operations) as its example; `acl-admin` uses CMS pages

- Phase 6 (2026-12-18):
  - Lessons `quote-to-order`, `totals-collectors`, `payment-shipping`, capstones `life-of-add-to-cart` and `life-of-product-page`; chapter 8 and the capstones complete
  - Example amounts in `totals-collectors` (prices, 10% coupon, 8% tax) are illustrative; flat rate 5.00 per item is the core default
  - No core 2.4.7 module declares a payment gateway `Adapter` facade, so `payment-shipping` shows the gateway di.xml with an invented `Vendor\Pay` module (labelled)
  - The product-page capstone cites Hyvä's `private-content.phtml` (public repo); re-check it in the Phase 8 accuracy review

- Phase 7 (2026-12-18):
  - Exercises tab (`#/exercises`, `src/exercises/`): 3 questions per lesson (90), each with an explanation and a "Review step" link; best score kept in localStorage and shown in the sidebar; the last step of each lesson links to its quiz
  - Reference tab (`#/reference/:slug`, `src/reference/`): 53 glossary terms and a cheat sheet of XML files, view files, key classes and CLI commands. Lesson text links a term when an inline `code` or **bold** span matches it (once per step)
  - Ctrl+K / ⌘K search (`cmdk`) over lessons, steps and glossary, with word matching instead of cmdk's fuzzy default
  - Progress: per-chapter bars, a "Continue" link, and `#/` resumes at the last lesson and step visited
  - `npm run validate` checks quizzes (counts, answers, steps) and the glossary (slugs, lessons, steps, and that every match string occurs in lesson text)
  - Quiz answers and glossary definitions restate lesson text that was verified in earlier phases; include them in the Phase 8 accuracy review

- Phase 8 (2026-12-18):
  - Accessibility: skip link, visible focus ring, `aria-current` step pills, a live region announcing "Step n of N: title", labelled scene figures, focusable scroll areas, quiz focus moves to the explanation. Contrast fixes: line numbers, dimmed code lines (now plain grey instead of faded colours), EAV type labels. `tests/a11y.spec.ts` runs axe (WCAG 2.1 A/AA) on lessons, both playgrounds, exercises and reference at all three widths
  - Reduced motion: primitives use `duration: 0` under `prefers-reduced-motion`, plus a CSS catch-all; a test asserts no running animations after stepping
  - Mobile: course menu drawer (☰) below 1000 px with focus handling and Escape, `n/N` step counter, icon-only Previous/Next at ≤ 640 px; Playwright now runs desktop, 768 px (tablet) and 390 px (mobile). Fixed: sidebar only highlighted the current lesson on step 1
  - SEO and sharing: page titles per route; `scripts/share-pages.ts` writes `/l/<lesson>/` landing pages (title, summary, learn list, steps, Open Graph tags) plus `sitemap.xml` and `robots.txt`; `?step=N` jumps into that step. "Copy link" on each step copies the share URL. `public/og.png` (from `npm run og-image`) and a favicon. Absolute URLs need `SITE_URL` (Vercel: falls back to `VERCEL_PROJECT_PRODUCTION_URL`)
  - Smoke tests now run against the production build (`vite preview`), which removed load timeouts and covers the share pages; local workers capped at 8
  - "Report an error" link per step: pre-filled GitHub issue (lesson, step, link, pinned version, label `content-error`)
  - Accuracy review: `npm run check:source` (needs `MAGENTO_SRC`) checks every class, method, module, path, CLI command and code identifier in lessons, code panels, quizzes, glossary and cheat sheet against the 2.4.7 checkout; its 29 remaining hits were each checked by hand (virtual types, runtime-built names such as `at_*`, `*_cl`, `cat_p_42`, invented example names). Every lesson's step text, all 90 quiz answers and all 53 glossary terms were re-read, and doubtful claims re-checked in source. Hyvä claims re-checked against the public repos (Tailwind 4, no parent theme, `initQtyField`, `private-content.phtml` → `customer/section/load`)
  - Fixes from the review: totals-collectors omitted SalesRule `shipping_discount` (400) and used 400 for its invented fee (now 420); `app:config:dump` also writes sensitive and environment values to `env.php` (scopes lesson, cheat sheet); resource model glossary said load runs in a transaction (only save and delete do); a quiz explanation covered only Varnish, now the built-in cache too
  - Docs: `LICENSE` (MIT), `LICENSE-CONTENT` (CC BY-SA 4.0, with exceptions for quoted Magento and Hyvä code), README rewritten, `docs/launch-post.md` draft
  - Trademark: see Notes

## Needs verification
- (none) All Phase 1 lessons verified against the 2.4.7 tag; sources are listed in each lesson's header comment.

- Phase 1 (2026-12-18):
  - Lessons `layered-architecture`, `module-anatomy`, `cli-lifecycle`, `areas`, `webapi-graphql` (8 steps each, wide + compact layouts)
  - `src/scene/flow.tsx`: `makeFlowScene()` builds a boxes-and-arrows Scene, `nodeIds` and `refs` from node text, edges and two layouts
  - request-lifecycle re-verified against 2.4.7; fixed: `pub/` holds other entry scripts too, error handler is set in `Bootstrap::run()` (not app/bootstrap.php), the ObjectManager is built when the Bootstrap is created, `crontab` is not picked by front name, FrontController snippet now matches the real loop, urlrewrite returns a `Forward`
  - Root route now opens `layered-architecture`

## Notes
- Trademark (checked 2026-12-18 against adobe.com/legal/permissions/trademarks.html and the linked guidelines and trademark-list PDFs): "Magento" and "Magento Open Source" are on Adobe's trademark list. The general rules forbid an Adobe mark in a product, service or domain name. The rules for publications and training material allow the mark in a title if it is no more prominent than the rest of the title, if the site carries an all-caps "NOT AUTHORIZED, ENDORSED OR SPONSORED BY ADOBE" statement and the trademark attribution (both now in the sidebar, share pages, README and LICENSE-CONTENT), and if the site uses no Adobe logos. A domain containing "magento" needs Adobe's written permission. Resolved 2026-12-18: renamed to **E-Com**, with "Magento 2 architecture, animated" as a descriptive tagline, and the logo letter changed from M to E. Keep "magento" out of the domain. The GitHub repository is still named `magento-visualized`; a repository name is not a domain, but renaming it would be more consistent.
- The main JS chunk is about 660 kB (all lessons in one bundle). Fine for now; lazy-loading lessons would help on slow mobile connections.
- Data-layer facts (2.4.7): CMS block/page resource models save through the EntityManager, not AbstractDb::save (use customer groups for the classic path); patch aliases are only recorded after apply(), registration checks the class name only; EAV sample attribute ids in eavSql.ts are illustrative.
- Plugin order facts (2.4.7): missing sortOrder = PHP_INT_MIN (runs first); an around plugin nests every plugin sorted after it, while its own before/after stay at the outer level; observers have no sortOrder.
- Course-wide accuracy facts worth reusing: the compiled DI config is used whenever `generated/metadata/global.php` exists, whatever the deploy mode; in production `pub/static.php` returns 404 unless on-demand static deploy is enabled.
- Lessons must now provide `nodeIds` and `refs(state)` so validate can check node ids.
- Code snippets need `lang`; `highlight` was renamed to `focus`.
- On screens ≤ 1000 px the sidebar is hidden, so there is no lesson navigation on mobile yet (Phase 8 mobile pass, or earlier once there are more lessons).
