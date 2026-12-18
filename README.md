# E-Com

**Magento 2 architecture, animated.**

Animated, step-by-step lessons on Magento 2 / Adobe Commerce architecture, for developers coming from other stacks (Laravel, Symfony, Spring).
30 lessons across 9 chapters, from `pub/index.php` to checkout, each with a short quiz, plus a glossary, a cheat sheet and two playgrounds (a plugin-chain simulator and an EAV SQL explorer).

Every lesson is checked against **Magento Open Source 2.4.7**. Each lesson file lists the core source files its claims were checked against.

Static site: Vite, React 18, TypeScript (strict), Framer Motion, react-router (hash routes). No backend; progress is kept in `localStorage`.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # typecheck, production build to dist/, share pages and sitemap
npm run validate     # lesson, quiz and glossary data checks
npm run test:smoke   # Playwright on the production build: every lesson and step at 1280, 768 and 390 px, axe a11y checks
```

Optional:

```bash
SITE_URL=https://example.com npm run build   # absolute URLs for canonical links, og:image and sitemap.xml
npm run og-image                              # re-render public/og.png
MAGENTO_SRC=/path/to/magento2 npm run check:source   # check every class, method, path and identifier the course names against a checkout of the pinned tag
```

On Vercel, `SITE_URL` falls back to the production domain.

Keys: ← → change step, Space toggles autoplay, Ctrl+K (⌘K) searches lessons, steps and glossary terms.

## How it works

Lessons are **data**; a generic engine plays them.

| Path | Role |
| --- | --- |
| `src/types.ts` | `Lesson<S>` and `Step<S>`. A step holds text, an optional code excerpt and a target **scene state** |
| `src/lessons/*.tsx` | One file per lesson: a `Scene` (SVG that renders any state) and its steps |
| `src/scene/` | Primitives (`SceneNode`, `Edge`, `Packet`, `Group`, `Callout`, `Stack`, `Table`) and `makeFlowScene()` |
| `src/components/` | `LessonView` (routes, keys, autoplay), `Sidebar`, `CodePanel` (Shiki), `RichText`, `SearchPalette` |
| `src/exercises/`, `src/reference/` | Quizzes, glossary and cheat sheet |
| `src/playground/` | Plugin chain and EAV explorer, with models checked by `npm run validate` |
| `scripts/` | `validate`, `share-pages` (static `/l/<lesson>/` pages for link previews and search), `og-image`, `check-source` |

A step only declares where the scene should end up; the scene animates between states, so Previous and Next both work. With `prefers-reduced-motion` the scene jumps straight to each step's end state.

## Contributing

Found a mistake? Every step has a **Report an error** link that opens a pre-filled issue. A link to the 2.4.7 source that shows the right answer helps most.

To add a lesson, copy an existing one, set `nodeIds` and `refs` so `npm run validate` can check node ids, register it in `src/lessons/index.ts`, and add its id to `src/curriculum.ts`. `CLAUDE.md` has the full definition of done and the content-accuracy rules.

## License

- Code: MIT (`LICENSE`).
- Course content (lesson text, scenes, quizzes, glossary, images): CC BY-SA 4.0 (`LICENSE-CONTENT`).
- Short excerpts of Magento Open Source (OSL-3.0 / AFL-3.0) and Hyvä (OSL-3.0) stay under their own licenses.

THIS PROJECT IS NOT AUTHORIZED, ENDORSED OR SPONSORED BY ADOBE, PUBLISHER OF MAGENTO. Adobe, Magento and Adobe Commerce are either registered trademarks or trademarks of Adobe in the United States and/or other countries.
