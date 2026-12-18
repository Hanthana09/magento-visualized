import type { FC } from 'react';

export type CodeLang = 'php' | 'xml' | 'js' | 'phtml' | 'sql';

export type CodeSnippet = {
  /** Shown in the panel header: a path, or a class name plus "(simplified)". */
  file: string;
  lang: CodeLang;
  snippet: string;
  /** 1-based lines to focus; the other lines are dimmed. */
  focus?: number[];
};

/**
 * What the scene should look like at a given step.
 * Each lesson defines its own scene-state shape (S).
 */
export type Step<S> = {
  title: string;
  kind: 'Concept' | 'Flow' | 'Code';
  /** Paragraphs. Inline `code` and **bold** are supported by <RichText>. */
  body: string[];
  stat?: { value: string; label: string };
  /** Target scene state for this step. */
  scene: S;
  code?: CodeSnippet;
  /** Index into lesson.learn that becomes "learned" at this step. */
  learn?: number;
};

export type SceneProps<S> = {
  state: S;
  /** True on narrow screens (≤ 640 px): the scene should use its compact layout. */
  compact: boolean;
};

// `any` default: the registry holds lessons with different scene-state shapes,
// and Scene's props are contravariant in S, so `unknown` would not accept them.
export type Lesson<S = any> = {
  id: string;
  title: string;
  summary: string;
  minutes: number;
  learn: string[];
  steps: Step<S>[];
  Scene: FC<SceneProps<S>>;
  /** Every node id the scene can draw. Used by `npm run validate`. */
  nodeIds: string[];
  /** The node ids a scene state refers to. Used by `npm run validate`. */
  refs: (state: S) => string[];
};

export type CurriculumChapter = {
  id: string;
  title: string;
  lessons: { id: string; title: string }[];
};
