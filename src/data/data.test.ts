import { describe, expect, it } from 'vitest';
import { CATEGORY_IDS } from '../config/categories';
import { RELATION_TYPE_IDS } from '../config/relations';
import { MANAGEMENT, QUESTION_GOALS, SCOPES, TOUR_GOALS } from '../config/facets';
import { comparisons, concepts, connections, exams, questions, services, tours } from '../test/content';
import type { Notice } from '../types';
import { examTask } from './concepts';
import iconMap from '../../scripts/icon-map.json';
import noticesData from './notices.json';
import sprite from '../assets/aws-icons.svg?raw';

/** Guards the content files: the JSON is hand-edited, so these catch typos and dangling ids. */

const ids = Object.keys(services);
const MAX_TAGLINE = 22;

describe('the parts of the content', () => {
  const whole = import.meta.glob<object | object[]>('./{services,concepts}/*.json', { eager: true, import: 'default' });
  const contents = Object.entries(whole);

  it('put back together, are the services and concepts as written', () => {
    const written = contents.filter(([path]) => path.includes('/services/')).flatMap(([, file]) => Object.entries(file));
    expect(ids).toHaveLength(written.length);
    written.forEach(([id, service]) => expect(services[id]).toMatchObject(service));

    const entries = contents.filter(([path]) => path.includes('/concepts/')).flatMap(([, file]) => file as { id: string }[]);
    expect(concepts).toHaveLength(entries.length);
    entries.forEach((entry) => expect(concepts.find(({ id }) => id === entry.id)).toMatchObject(entry));
  });
});

describe('services/*.json', () => {
  it('has a broad set of services', () => {
    expect(ids.length).toBeGreaterThanOrEqual(140);
  });

  it.each(ids)('%s has complete content', (id) => {
    const s = services[id];
    expect(s.name.trim()).not.toBe('');
    expect(s.fullName.trim()).not.toBe('');
    expect(s.summary.trim()).not.toBe('');
    expect(s.example.trim()).not.toBe('');
    expect(s.extendedDescription.trim()).not.toBe('');
    expect(s.keyPoints.length).toBeGreaterThanOrEqual(1);
    expect(s.pickWhen.trim()).not.toBe('');
    expect(CATEGORY_IDS).toContain(s.category);
    expect(Object.keys(SCOPES)).toContain(s.scope);
    expect(Object.keys(MANAGEMENT)).toContain(s.management);
  });

  it.each(ids)('%s has a tagline short enough for a tile', (id) => {
    expect(services[id].tagline.length).toBeGreaterThan(0);
    expect(services[id].tagline.length).toBeLessThanOrEqual(MAX_TAGLINE);
  });

  it.each(ids)('%s has 3-12 https resources', (id) => {
    const { resources } = services[id];
    expect(resources.length).toBeGreaterThanOrEqual(3);
    expect(resources.length).toBeLessThanOrEqual(12);
    resources.forEach(({ title, url }) => {
      expect(title.trim()).not.toBe('');
      expect(url).toMatch(/^https:\/\//);
    });
  });

  it.each(ids)('%s has an icon in the sprite', (id) => {
    expect(iconMap).toHaveProperty(id);
    expect(sprite).toContain(`<symbol id="${id}"`);
  });

  it('fills every map zone', () => {
    const used = new Set(Object.values(services).map(({ category }) => category));
    expect([...used].sort()).toEqual([...CATEGORY_IDS].sort());
  });

  it('has unique display names', () => {
    const names = Object.values(services).map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('connections.json', () => {
  it.each(connections.map((c) => [`${c.from}->${c.to}`, c] as const))('%s is valid', (_, c) => {
    expect(services[c.from], `unknown from: ${c.from}`).toBeDefined();
    expect(services[c.to], `unknown to: ${c.to}`).toBeDefined();
    expect(c.from).not.toBe(c.to);
    expect(RELATION_TYPE_IDS).toContain(c.type);
    expect(c.verb.trim()).not.toBe('');
  });

  it('has no duplicate directed edges', () => {
    const keys = connections.map(({ from, to }) => `${from}->${to}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('connects every service to at least one other', () => {
    const connected = new Set(connections.flatMap(({ from, to }) => [from, to]));
    expect(ids.filter((id) => !connected.has(id))).toEqual([]);
  });
});

describe('tours.json', () => {
  it('has unique ids', () => {
    const tourIds = tours.map(({ id }) => id);
    expect(new Set(tourIds).size).toBe(tourIds.length);
  });

  it.each(tours.map((t) => [t.id, t] as const))('%s references real services', (_, tour) => {
    expect(tour.steps.length).toBeGreaterThanOrEqual(3);
    expect(Object.keys(TOUR_GOALS)).toContain(tour.goal);
    expect(tour.watchOut.trim()).not.toBe('');
    tour.steps.forEach(({ service, links, text }) => {
      expect(services[service], `unknown step service: ${service}`).toBeDefined();
      (links ?? []).forEach((link) => expect(services[link], `unknown link: ${link}`).toBeDefined());
      expect(text.trim()).not.toBe('');
    });
  });
});

describe('comparisons.json', () => {
  it.each(comparisons.map((c) => [c.id, c] as const))('%s only points at services it compares', (_, comparison) => {
    const compared = comparison.services.map(({ service }) => service);
    expect(new Set(compared).size).toBe(compared.length);
    compared.forEach((id) => expect(services[id], `unknown service: ${id}`).toBeDefined());
    comparison.clues.forEach(({ service }) => expect(compared).toContain(service));
  });
});

describe('concepts/*.json', () => {
  it('has unique ids', () => {
    const conceptIds = concepts.map(({ id }) => id);
    expect(new Set(conceptIds).size).toBe(conceptIds.length);
  });

  it.each(concepts.map((c) => [c.id, c] as const))('%s is complete and points at real services', (_, concept) => {
    expect(concept.terms.length).toBeGreaterThanOrEqual(5);
    expect(concept.checks.length).toBeGreaterThanOrEqual(2);
    expect(concept.remember.trim()).not.toBe('');
    expect(concept.example.situation.trim()).not.toBe('');
    expect(concept.example.solution.trim()).not.toBe('');
    const shown = concept.services.map(({ service }) => service);
    expect(new Set(shown).size).toBe(shown.length);
    shown.forEach((id) => expect(services[id], `unknown service: ${id}`).toBeDefined());
  });

  it.each(concepts.map((c) => [c.id, c.figure] as const))('%s has a figure that can be drawn', (_, figure) => {
    expect(figure.caption.trim()).not.toBe('');
    switch (figure.kind) {
      case 'flow':
        expect(figure.steps.length).toBeGreaterThanOrEqual(3);
        figure.steps.forEach(({ service }) => service && expect(services[service], `unknown service: ${service}`).toBeDefined());
        break;
      case 'scale':
        // At least one bar needs a length, since the longest one sets the scale.
        expect(Math.max(...figure.steps.map(({ level }) => level))).toBeGreaterThan(0);
        break;
      case 'nest':
        expect(figure.layers.length).toBeGreaterThanOrEqual(2);
        break;
      case 'split':
        expect(figure.sides).toHaveLength(2);
        break;
      case 'grid':
        figure.rows.forEach(({ cells }) => expect(cells).toHaveLength(figure.columns.length));
        figure.mark?.forEach((text) => expect(figure.rows.flatMap(({ cells }) => cells)).toContain(text));
        break;
    }
  });

  const withJson = concepts.filter(({ snippet }) => snippet?.language.startsWith('JSON'));
  it.each(withJson.map((c) => [c.id, c.snippet!.code] as const))('%s shows JSON that parses', (_, code) => {
    // Some snippets are a part of a larger document: properties without the braces around them.
    expect(() => JSON.parse(code.startsWith('{') ? code : `{${code}}`)).not.toThrow();
  });

  it.each(exams.map((e) => [e.id, e] as const))('covers every task statement of %s, and names no others', (id, exam) => {
    const inGuide = exam.domains.flatMap(({ tasks }, d) => Array.from({ length: tasks }, (_, t) => `${d + 1}.${t + 1}`));
    const covered = new Set(concepts.flatMap(({ tasks }) => tasks[id] ?? []));
    expect([...covered].sort()).toEqual(inGuide);
  });

  it.each(exams.map((e) => [e.id, e] as const))('gives every domain of %s something to list', (id, exam) => {
    const listed = new Set(concepts.map((concept) => examTask(concept, id)?.domain));
    exam.domains.forEach((_, domain) => expect(listed).toContain(domain));
  });
});

describe('exams.json', () => {
  it.each(exams.map((e) => [e.id, e] as const))('%s has domains adding up to 100% and known services', (_, exam) => {
    expect(exam.domains.reduce((sum, { weight }) => sum + weight, 0)).toBe(100);
    expect(new Set(exam.services).size).toBe(exam.services.length);
    exam.services.forEach((id) => expect(services[id], `unknown service: ${id}`).toBeDefined());
  });
});

describe('notices.json', () => {
  const notices = [
    ...Object.entries(noticesData.services),
    ...Object.entries(noticesData.exams),
  ].flatMap(([id, list]) => list.map((notice) => [id, notice as Notice] as const));

  it('only names real services and exams', () => {
    Object.keys(noticesData.services).forEach((id) => expect(services[id], `unknown service: ${id}`).toBeDefined());
    Object.keys(noticesData.exams).forEach((id) => expect(exams.map((e) => e.id as string)).toContain(id));
  });

  it.each(notices)('%s has a dated, sourced notice', (_, { closed, ends, url, sources = [], checked }) => {
    expect(closed ?? ends).toBeDefined();
    [closed, ends, checked].forEach((day) => day && expect(day).toMatch(/^\d{4}-\d{2}-\d{2}$/));
    expect(checked).toBeDefined();
    [url, ...sources].forEach((source) => expect(source).toMatch(/^https:\/\/(docs\.)?aws\.amazon\.com\//));
    if (closed && ends) expect(closed < ends).toBe(true);
  });
});

describe('questions.json', () => {
  it.each(questions.map((q) => [q.prompt, q] as const))('%s', (_, { service, goal, prompt, why }) => {
    expect(services[service], `unknown service: ${service}`).toBeDefined();
    expect(Object.keys(QUESTION_GOALS)).toContain(goal);
    expect(why.trim()).not.toBe('');
    // A prompt that names its answer is no question.
    expect(prompt.toLowerCase()).not.toContain(services[service].name.toLowerCase());
  });
});
