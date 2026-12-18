import type { Lesson } from '../types';
import { requestLifecycle } from './requestLifecycle';

/**
 * Lesson registry. To add a lesson: create a file that exports a `Lesson`,
 * register it here, and make sure its id exists in src/curriculum.ts.
 */
export const lessons: Record<string, Lesson> = {
  [requestLifecycle.id]: requestLifecycle,
};
