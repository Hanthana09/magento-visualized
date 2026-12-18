# Magento Visualized

Animated, step-by-step lessons on Magento 2 / Adobe Commerce architecture.
Vite + React + TypeScript + Framer Motion. Static output, no backend.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build       # typecheck + outputs dist/ (deployed to Vercel)
npm run validate    # check lesson data against the curriculum
npm run test:smoke  # Playwright: every lesson and step, desktop and 390 px
```

Keys: ← → step, Space toggles autoplay. `#/dev/primitives` shows every scene primitive.

## How it works

Lessons are **data**; a generic engine plays them.

- `src/types.ts`: `Lesson` and `Step` types. A step holds text, an optional code snippet and a target **scene state**.
- `src/lessons/*.tsx`: one file per lesson. It exports a `Scene` component (an SVG that renders any scene state) and the list of steps.
- `src/scene/primitives.tsx`: reusable `SceneNode`, `Edge`, `Packet`, `Group`, `Callout`, `Stack`, `Table`.
- `src/components/CodePanel.tsx`: Shiki-highlighted code (`php`, `xml`, `js`, `phtml`) with per-step `focus` lines.
- `src/components/LessonView.tsx`: routing (`#/lesson-id/step`), keyboard, autoplay, step pills, "You'll learn" ticks. Scenes get a `compact` prop below 640 px.
- `src/curriculum.ts`: the full planned course. Lessons not yet in `src/lessons/index.ts` appear as "soon".

## Add a lesson

1. Copy `src/lessons/requestLifecycle.tsx`, change the nodes, scene state and steps.
2. Set `nodeIds` and `refs` so `npm run validate` can check node ids.
3. Register it in `src/lessons/index.ts`.
4. Make sure its `id` matches an entry in `src/curriculum.ts`.
