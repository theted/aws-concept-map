import { describe, expect, it } from 'vitest';
import { baseState, fixtureContext as ctx, fixtureQuestions as questions } from '../test/fixtures';
import { activeQuestion, answer, createQuiz, firstOfCategory, isFinished, nextQuestion, questionPool, shuffle } from './quiz';

describe('questionPool', () => {
  it('offers every question without an exam and only in-scope ones with it', () => {
    expect(questionPool(ctx, null)).toEqual([0, 1, 2]);
    expect(questionPool(ctx, 'clf')).toEqual([0]);
    expect(questionPool(ctx, 'saa')).toEqual([0, 1]);
  });
});

describe('shuffle', () => {
  it('keeps all items and leaves the input alone', () => {
    const input = [1, 2, 3, 4, 5];
    expect(shuffle(input).sort()).toEqual(input);
    expect(shuffle(input, () => 0)).not.toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('a round', () => {
  it('counts only the first pick', () => {
    const wrong = answer(createQuiz([1, 0]), questions, 's3');
    expect(wrong).toMatchObject({ picked: 's3', missed: [1] });
    expect(answer(wrong, questions, 'ddb')).toBe(wrong);
  });

  it('counts a revealed answer as missed', () => {
    expect(answer(createQuiz([0]), questions, '')).toMatchObject({ picked: '', missed: [0] });
  });

  it('moves on and finishes', () => {
    const right = answer(createQuiz([0]), questions, 'lambda');
    expect(right.missed).toEqual([]);
    const done = nextQuestion(right);
    expect(done).toMatchObject({ index: 1, picked: null, hint: false });
    expect(isFinished(done)).toBe(true);
  });
});

describe('activeQuestion', () => {
  it('pauses while a service is open or another mode is active', () => {
    const quiz = createQuiz([0]);
    expect(activeQuestion(baseState({ mode: 'practice', quiz }), ctx)).toBe(questions[0]);
    expect(activeQuestion(baseState({ mode: 'practice', quiz, selected: 's3' }), ctx)).toBeNull();
    expect(activeQuestion(baseState({ mode: 'explore', quiz }), ctx)).toBeNull();
  });
});

describe('firstOfCategory', () => {
  it('stays within the exam', () => {
    expect(firstOfCategory(ctx, null, 'ddb')).toBe('ddb');
    expect(firstOfCategory(ctx, 'clf', 'lambda')).toBe('lambda');
  });
});
