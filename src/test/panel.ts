import { vi } from 'vitest';
import { createPanelView, type PanelCallbacks } from '../views/panel/panelView';
import { fixtureContext as ctx } from './fixtures';

/** A side panel on an empty page, with every callback watched. */
export const setupPanel = () => {
  const root = document.createElement('aside');
  document.body.replaceChildren(root);
  const callbacks: PanelCallbacks = {
    onSelect: vi.fn(),
    onTour: vi.fn(),
    onComparison: vi.fn(),
    onConcept: vi.fn(),
    onTrip: vi.fn(),
    onWay: vi.fn(),
    onWholeMap: vi.fn(),
    onAllTypes: vi.fn(),
    onExam: vi.fn(),
    onStep: vi.fn(),
    onNext: vi.fn(),
    onPrev: vi.fn(),
    onClose: vi.fn(),
    onConcepts: vi.fn(),
    onPractice: vi.fn(),
    onForgetMixups: vi.fn(),
    onStartQuiz: vi.fn(),
    onHint: vi.fn(),
    onReveal: vi.fn(),
    onNextQuestion: vi.fn(),
    onFocusEdge: vi.fn(),
    onReload: vi.fn(),
  };
  const view = createPanelView(root, ctx, callbacks);
  const click = (selector: string) =>
    root.querySelector(selector)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  return { root, view, callbacks, click };
};
