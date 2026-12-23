import { describe, expect, it } from 'vitest';
import { fixtureConcepts } from '../test/fixtures';
import { conceptsFeaturing, conceptsFor, examTask, nextConcept } from './concepts';

const [state, access] = fixtureConcepts;
const ids = (list: readonly { id: string }[]) => list.map(({ id }) => id);

describe('concepts by exam', () => {
  it('finds the domain from the number of the main task', () => {
    expect(examTask({ ...state, tasks: { saa: ['3.2', '1.1'] } }, 'saa')).toEqual({ task: '3.2', domain: 2 });
    expect(examTask(state, 'saa')).toBeNull();
  });

  it('follows the guide of the exam, or the order of the file without one', () => {
    expect(ids(conceptsFor(fixtureConcepts, 'aif'))).toEqual(['state', 'access']);
    expect(ids(conceptsFor(fixtureConcepts, 'clf'))).toEqual(['access', 'state']);
    expect(ids(conceptsFor(fixtureConcepts, 'saa'))).toEqual([]);
    expect(ids(conceptsFor(fixtureConcepts, null))).toEqual(['state', 'access']);
  });

  it('continues within the exam, or by theme when the exam does not ask for the concept', () => {
    expect(nextConcept(fixtureConcepts, access, 'clf')?.id).toBe('state');
    expect(nextConcept(fixtureConcepts, state, 'clf')).toBeUndefined();
    expect(nextConcept(fixtureConcepts, state, 'saa')?.id).toBe('access');
  });

  it('puts concepts where the service matters most first', () => {
    const last = { ...access, id: 'last', services: [...access.services, { service: 'ddb', role: 'Also' }] };
    expect(ids(conceptsFeaturing([last, state], 'ddb'))).toEqual(['state', 'last']);
    expect(conceptsFeaturing(fixtureConcepts, 's3')).toEqual([]);
  });
});
