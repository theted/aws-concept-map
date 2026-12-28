import type { ConceptCard, ExamId } from '../types';

/** Where an exam lists a concept: under the domain of its main task statement. */
export const examTask = ({ tasks }: ConceptCard, exam: ExamId): { task: string; domain: number } | null => {
  const task = tasks[exam]?.[0];
  // Task statements are numbered per domain: 2.1 is the first one of the second domain.
  return task ? { task, domain: Number(task.split('.')[0]) - 1 } : null;
};

/** Concepts of one exam in the order of its guide, or all of them by theme. */
export const conceptsFor = (concepts: readonly ConceptCard[], exam: ExamId | null): ConceptCard[] => {
  if (!exam) return [...concepts];
  const task = (concept: ConceptCard): string => examTask(concept, exam)?.task ?? '';
  return concepts.filter((concept) => task(concept)).sort((a, b) => task(a).localeCompare(task(b)));
};

/** What to read after this one, staying within the exam when the concept is part of it. */
export const nextConcept = (concepts: readonly ConceptCard[], current: ConceptCard, exam: ExamId | null): ConceptCard | undefined => {
  const list = conceptsFor(concepts, exam && examTask(current, exam) ? exam : null);
  return list[list.indexOf(current) + 1];
};

/** Concepts that feature a service, those where it matters most first. */
export const conceptsFeaturing = (concepts: readonly ConceptCard[], id: string): ConceptCard[] => {
  const rank = ({ services }: ConceptCard): number => services.findIndex(({ service }) => service === id);
  return concepts.filter((concept) => rank(concept) >= 0).sort((a, b) => rank(a) - rank(b));
};
