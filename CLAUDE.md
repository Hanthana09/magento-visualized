# CLAUDE.md: E-Com (Magento 2 architecture, animated)

Animated, step-by-step lessons on Magento 2 / Adobe Commerce architecture, in the style of os-visualized.vercel.app.
Static site, no backend. Vite + React 18 + TypeScript (strict) + Framer Motion + react-router (HashRouter).

## How to work in this repo (read first)

Work **one phase at a time**, in order. The phases are listed below with checklists and exit criteria.

1. Read `docs/PROGRESS.md` (create it from the template at the bottom if missing) to see the current phase.
2. Only work on the phase the user names ("start phase 2") or the first unfinished one. Never start the next phase on your own.
3. Before coding, restate the phase scope in 3 to 5 lines and list any open decisions that block it. Ask once, with `AskUserQuestion` if available, otherwise in plain text.
4. Tick checklist items in this file's phase section as they are done (edit the `[ ]` to `[x]`) and update `docs/PROGRESS.md`.
5. At the end of the phase run the **phase gate** (below). If anything fails, fix it before reporting.
6. Report in at most 6 lines: what shipped, gate result, open issues, the next phase. Then stop and wait.

### Phase gate (every phase)

- `npm run build` passes (it runs `tsc --noEmit` first).
- `npm run validate` passes (lesson data validation, added in Phase 0).
- `npm run test:smoke` passes (Playwright visits every lesson and step, added in Phase 0).
- Every new lesson meets the **Lesson definition of done** below.
- No `any` added without a comment saying why; no unused exports or imports.

## Commands

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # typecheck + production build to dist/
npm run validate     # (Phase 0) check lesson data against the curriculum
npm run test:smoke   # (Phase 0) Playwright smoke test
```

## Architecture

Lessons are **data**; a generic engine plays them.

| Path | Role |
| --- | --- |
| `src/types.ts` | `Lesson<S>` and `Step<S>`; S is the lesson's scene-state shape |
| `src/curriculum.ts` | Full planned course (chapters and lesson ids). Unwritten lessons show as "soon" |
| `src/lessons/index.ts` | Registry of playable lessons |
| `src/lessons/<id>.tsx` | One lesson: a `Scene` component plus its `steps` |
| `src/scene/primitives.tsx` | Reusable SVG pieces (`SceneNode`, `Edge`, `Packet`; more in Phase 0) |
| `src/components/` | `LessonView` (routing, keys, step pills), `Sidebar`, `CodePanel`, `RichText` |
| `src/progress.ts` | `localStorage` progress hook |

Rules:
- A step only declares the **target scene state**; the scene component animates between states. Next and Previous must both work, so never mutate scene state over time.
- Lesson routes are `#/<lesson-id>/<step>`. Lesson ids come from `src/curriculum.ts` and must match the registry key.
- Prefer new primitives in `src/scene/primitives.tsx` over one-off SVG inside a lesson, when a second lesson would plausibly reuse them.
- Colours come from CSS variables in `src/styles.css`. Respect `prefers-reduced-motion`.
- Keep a step's text to 2 short paragraphs plus an optional stat or code panel.

## Content accuracy (most important rule)

This course teaches architecture; a wrong class name or order is worse than a missing lesson.

- Target one pinned Magento version, recorded in `docs/PROGRESS.md` under "Pinned version". If it is not set, ask the user at the start of Phase 1.
- Before writing a lesson, check each claim against the real core source for the pinned version (a local Magento install, `vendor/magento/*`, or the official GitHub repository). Do not rely on memory for class names, method names, `di.xml` sort orders or call order.
- Put a header comment in each lesson file listing the source files checked, for example `// Verified against: pub/index.php, Magento\Framework\App\Http::launch (2.4.7)`.
- If you could not verify something, mark it in the lesson with a `// UNVERIFIED:` comment and list it in `docs/PROGRESS.md` under "Needs verification". Never present guesses as fact.
- Code snippets shown in lessons are short excerpts. Label simplified ones "(simplified)". Do not paste long passages of Adobe or Magento source; paraphrase and show only the lines that make the point.
- Prefer behaviour that is true for the default frontend; call out where Hyvä, Adobe Commerce (B2B, staging) or configuration changes it.

## Lesson definition of done

- [ ] Registered in `src/lessons/index.ts`; id exists in `src/curriculum.ts`.
- [ ] 6 to 9 steps; every step has a clear single point; the first and last steps are an orienting step and a recap.
- [ ] `learn` list has 4 to 6 items and each is attached to a step.
- [ ] At least one step shows real code or XML (a short excerpt) where the lesson is about code.
- [ ] Scene has a stable layout (nodes do not jump between steps) and is readable at 390 px width.
- [ ] Facts verified per "Content accuracy"; header comment lists the sources.
- [ ] Appears in the smoke test; `npm run validate` passes.

## Lesson authoring workflow

1. Outline: title, one-sentence summary, learning goals, step titles. Show the outline to the user only for Phase 2 and later lessons that introduce a new primitive.
2. Verify facts against source (see above).
3. Scene: define the state type, node layout and edges; reuse primitives.
4. Steps: text, optional stat and code, target scene state, `learn` index.
5. Run the dev server and click through every step forward and back.
6. Update `docs/PROGRESS.md`.

---

## Phases

Effort in working days. MVP = Phases 0 to 2.

### Phase 0: Engine hardening (2 to 3 days)

- [x] Primitives: `Stack` (plugin chain, call stack), `Table` (EAV and DB rows), `Group` (module or layer box), `Callout`.
- [x] Code panel: Shiki highlighting for PHP, XML, JS and PHTML; per-step focus lines.
- [x] Autoplay with Space to pause; scenes resize cleanly on mobile.
- [x] `npm run validate`: every `learn` index exists, every scene node id exists, every curriculum lesson id is unique, every registered lesson is in the curriculum.
- [x] `npm run test:smoke`: Playwright visits every lesson and step with no console errors.
- [ ] Vercel deploy and GitHub Actions (typecheck, build, validate, smoke).

Exit: request-lifecycle lesson passes CI, works on mobile, has a live URL.

### Phase 1: Foundations and request flow (4 to 5 days)

Ask the user for the pinned Magento version first.

- [x] `layered-architecture`: Presentation, Service, Domain, Persistence layers
- [x] `module-anatomy`: `registration.php`, `module.xml`, `etc/`, `app/code` vs `vendor`
- [x] `cli-lifecycle`: `bin/magento` and `setup:upgrade`, `di:compile`, static content deploy
- [x] `areas`: areas and routing
- [x] `webapi-graphql`: REST and GraphQL requests (reuse the request-lifecycle scene shape)
- [x] Re-verify the existing `request-lifecycle` lesson (router sort orders, `Http::launch` order) against the pinned version.

Exit: chapters 1 and 2 complete.

### Phase 2: DI, plugins and events (5 to 6 days)

- [x] `object-manager`: ObjectManager and `di.xml`
- [x] `preferences-virtual-types`
- [x] `factories-proxies`: factories, proxies, `generated/`
- [x] `plugins`: before, around, after; sort order; call stack; limits (final classes, static methods)
- [x] `events-observers`
- [x] `plugin-vs-observer`: when to use plugin, observer or preference
- [x] Playground v1: plugin-chain simulator (add before, around and after plugins with sort orders; show call order and return values). Enable the Playground tab.

Exit: chapters 3 and 4 complete; Playground tool works. **MVP: stop here and ask the user whether to publish.**

### Phase 3: Data layer (4 to 5 days)

- [x] `service-contracts`: Service Contracts and repositories (`Api` vs `Model`, `SearchCriteria`)
- [x] `resource-models`: models, resource models, collections
- [x] `declarative-schema`: `db_schema.xml`, data and schema patches
- [x] `eav`: attribute tables, value-per-row storage, flat tables, why EAV gets slow
- [x] Playground v2: EAV explorer (pick attributes, see joins and generated SQL)

Exit: chapter 5 complete.

### Phase 4: Frontend (4 to 5 days)

- [x] `layout-xml`: layout XML, blocks, templates (PHTML)
- [x] `ui-components`: UI Components and Knockout (XML to JSON to KO)
- [x] `requirejs`: RequireJS, `requirejs-config.js`, static content
- [x] `themes-hyva`: theme fallback; Hyvä (Alpine, Tailwind) compared with Luma

Exit: chapter 6 complete.

### Phase 5: Platform services (5 to 6 days)

- [x] `scopes`: websites, stores, store views, config scope resolution
- [x] `indexers`: Update on Save vs Schedule, mview, changelog tables
- [x] `caching`: cache types and tags, full page cache, Varnish and ESI
- [x] `queues-cron`: message queues (consumers) and cron
- [x] `acl-admin`: admin routes, ACL, UI listings and forms

Exit: chapter 7 complete.

### Phase 6: Commerce flows and capstones (4 to 5 days)

- [x] `quote-to-order`: quote, order, invoice, shipment
- [x] `totals-collectors`
- [x] `payment-shipping`: payment and shipping method pipelines
- [x] `life-of-add-to-cart`: capstone reusing earlier scenes
- [x] `life-of-product-page`: capstone reusing earlier scenes

Exit: full course playable.

### Phase 7: Learning features (3 to 4 days)

- [x] Exercises tab: end-of-lesson quiz (3 to 5 questions per lesson, data-driven, answers explained).
- [x] Reference tab: glossary and cheat sheet of key classes and XML files; link terms from lesson steps.
- [x] Ctrl+K search over lessons, steps and glossary (`cmdk`).
- [x] Per-chapter progress; resume where the user left off.

Exit: all four top tabs work.

### Phase 8: Polish and launch (3 to 4 days)

- [x] Accessibility: keyboard, contrast, reduced-motion fallback (static end-state per step).
- [x] Mobile pass at 390 px and 768 px.
- [x] SEO and share metadata per lesson; optional privacy-friendly analytics.
- [x] Full accuracy review of every lesson against the pinned version; "report an error" link.
- [x] License, repository docs, launch post draft.

Exit: public launch. Check Adobe's trademark policy on the name before going public.

---

## Open decisions (ask the user; record answers in `docs/PROGRESS.md`)

1. Magento version to pin (2.4.7, 2.4.8 or latest).
2. Public or private repository until the MVP.
3. Audience: beginners or developers coming from other stacks.
4. Product name and domain.

## `docs/PROGRESS.md` template

```markdown
# Progress

Pinned version: (not set)
Repo visibility: (not set)
Audience: (not set)
Name/domain: Magento Visualized (provisional)

## Current phase
Phase 0 (not started)

## Done
- Starter: engine, request-lifecycle lesson

## Needs verification
- (none)

## Notes
```
