# Progress

Pinned version: 2.4.7 (decided 2026-12-18). Verify against the official tag: `git clone --depth 1 --branch 2.4.7 --filter=blob:none --sparse https://github.com/magento/magento2.git` (the local m2-community install is 2.4.9, so don't use it as the source of truth)
Repo visibility: private until the MVP (decided 2026-12-18)
Audience: developers coming from other stacks (Laravel, Symfony, Spring); skip PHP and web basics (decided 2026-12-18)
Name/domain: Magento Visualized (provisional)

## Current phase
Phase 1: done (2026-12-18). Phase 0's live Vercel URL is still waiting on the user to import the repo in Vercel.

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

## Needs verification
- (none) All Phase 1 lessons verified against the 2.4.7 tag; sources are listed in each lesson's header comment.

- Phase 1 (2026-12-18):
  - Lessons `layered-architecture`, `module-anatomy`, `cli-lifecycle`, `areas`, `webapi-graphql` (8 steps each, wide + compact layouts)
  - `src/scene/flow.tsx`: `makeFlowScene()` builds a boxes-and-arrows Scene, `nodeIds` and `refs` from node text, edges and two layouts
  - request-lifecycle re-verified against 2.4.7; fixed: `pub/` holds other entry scripts too, error handler is set in `Bootstrap::run()` (not app/bootstrap.php), the ObjectManager is built when the Bootstrap is created, `crontab` is not picked by front name, FrontController snippet now matches the real loop, urlrewrite returns a `Forward`
  - Root route now opens `layered-architecture`

## Notes
- Course-wide accuracy facts worth reusing: the compiled DI config is used whenever `generated/metadata/global.php` exists, whatever the deploy mode; in production `pub/static.php` returns 404 unless on-demand static deploy is enabled.
- Lessons must now provide `nodeIds` and `refs(state)` so validate can check node ids.
- Code snippets need `lang`; `highlight` was renamed to `focus`.
- On screens ≤ 1000 px the sidebar is hidden, so there is no lesson navigation on mobile yet (Phase 8 mobile pass, or earlier once there are more lessons).
