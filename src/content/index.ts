/**
 * Read-only access to the compiled content (src/generated/content.json, made by scripts/build-content.ts).
 * Later this can fetch a newer bundle from a server for over-the-air lesson updates.
 */
import data from '../generated/content.json';
import type { ContentBundle, Lesson, Bridge, Course } from './schema';

const bundle = data as unknown as ContentBundle;
export const content = {
  courses: (): Course[] => bundle.courses,
  lesson: (id: string): Lesson | undefined => bundle.lessons[id],
  bridge: (id: string): Bridge | undefined => bundle.bridges[id],
  hasLesson: (id: string) => id in bundle.lessons,
};
export type * from './schema';
