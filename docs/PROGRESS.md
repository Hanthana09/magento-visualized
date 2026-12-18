# Progress

Pinned version: (not set; ask at the start of Phase 1)
Repo visibility: private until the MVP (decided 2026-12-18)
Audience: (not set)
Name/domain: Magento Visualized (provisional)

## Current phase
Phase 0: done except the live Vercel URL (waiting on the user to import the GitHub repo in Vercel)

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
- request-lifecycle: all facts (router sort orders, `Http::launch` order, FPC plugin on `dispatch()`) are unverified until the version is pinned; re-verify in Phase 1. The lesson has no "Verified against" header yet.

## Notes
- Lessons must now provide `nodeIds` and `refs(state)` so validate can check node ids.
- Code snippets need `lang`; `highlight` was renamed to `focus`.
- On screens ≤ 1000 px the sidebar is hidden, so there is no lesson navigation on mobile yet (Phase 8 mobile pass, or earlier once there are more lessons).
