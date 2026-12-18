import type { Lesson } from '../types';
import { areas } from './areas';
import { cliLifecycle } from './cliLifecycle';
import { layeredArchitecture } from './layeredArchitecture';
import { moduleAnatomy } from './moduleAnatomy';
import { requestLifecycle } from './requestLifecycle';
import { webapiGraphql } from './webapiGraphql';

/**
 * Lesson registry. To add a lesson: create a file that exports a `Lesson`,
 * register it here, and make sure its id exists in src/curriculum.ts.
 */
export const lessons: Record<string, Lesson> = {
  [layeredArchitecture.id]: layeredArchitecture,
  [moduleAnatomy.id]: moduleAnatomy,
  [cliLifecycle.id]: cliLifecycle,
  [requestLifecycle.id]: requestLifecycle,
  [areas.id]: areas,
  [webapiGraphql.id]: webapiGraphql,
};
