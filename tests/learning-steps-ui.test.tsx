// @vitest-environment happy-dom
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import React from 'react';
import { render, cleanup, screen, fireEvent, configure } from '@testing-library/react';

// Dialog marks the app root inert and aria-hidden while open; in the test DOM
// that can include the dialog itself, as in settings-show-rail.test.tsx.
configure({ defaultHidden: true });
import type { LearningStep } from '../types';
import { installMemoryStorage } from './memory-storage';

const ctx: Record<string, unknown> = {};
vi.mock('../contexts/SpeakEasyContext.tsx', () => ({
  useSpeakEasy: () => new Proxy(ctx, { get: (o, k: string) => (k in o ? o[k] : (o[k] = vi.fn())) }),
}));

import StepStartScreen from '../components/learning/StepStartScreen';
import StepMap from '../components/learning/StepMap';
import HelpPages from '../components/learning/HelpPages';
import { Header } from '../components/Header';

const t = (k: string) => k;

const start = (step: LearningStep, current: LearningStep, extra: Partial<React.ComponentProps<typeof StepStartScreen>> = {}) => {
  const props = {
    onStart: vi.fn(), onGoToStep: vi.fn(), onNextStep: vi.fn(), onSeeAllSteps: vi.fn(), onClose: vi.fn(), onToggleSpeak: vi.fn(),
  };
  render(<StepStartScreen isOpen step={step} current={current} childName="Ada" speakOnTap speakNote={false} t={t} {...props} {...extra} />);
  return props;
};

describe('a step start screen', () => {
  afterEach(cleanup);

  it('shows the step, its goal, and what to do, not do and when to move on', () => {
    start(3, 3);
    for (const k of ['learning.step3.name', 'learning.step3.goal', 'learning.step3.do', 'learning.step3.dont', 'learning.step3.move_on'])
      expect(screen.getByText(k)).toBeTruthy();
  });

  it('Next step asks the check question; Not yet stays and comforts', () => {
    const { onNextStep } = start(3, 3);
    fireEvent.click(screen.getByRole('button', { name: 'learning.next_step' }));
    expect(screen.getByText('learning.step3.check')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'learning.check_no' }));
    expect(onNextStep).not.toHaveBeenCalled();
    expect(screen.getByText('learning.not_yet')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'learning.next_step' }));
    fireEvent.click(screen.getByRole('button', { name: 'learning.check_yes' }));
    expect(onNextStep).toHaveBeenCalledTimes(1);
  });

  it('the check question takes over the bottom bar, so it is never scrolled out of sight', () => {
    start(3, 3);
    fireEvent.click(screen.getByRole('button', { name: 'learning.next_step' }));
    expect(screen.queryByRole('button', { name: 'learning.start' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'learning.see_all' })).toBeNull();
    expect(screen.getByRole('button', { name: 'learning.check_yes' })).toBeTruthy();
  });

  it('an earlier step offers Go to this step with no question', () => {
    const { onGoToStep } = start(1, 3);
    expect(screen.queryByRole('button', { name: 'learning.next_step' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'learning.go_to_step' }));
    expect(onGoToStep).toHaveBeenCalled();
  });

  it('the last step has no Next step', () => {
    start(6, 6);
    expect(screen.queryByRole('button', { name: 'learning.next_step' })).toBeNull();
  });

  it('the speak switch shows on steps 1 to 4 only, with its note', () => {
    const { onToggleSpeak } = start(2, 2, { speakNote: true });
    fireEvent.click(screen.getByRole('switch', { name: 'modal.settings.speak_on_tap' }));
    expect(onToggleSpeak).toHaveBeenCalledWith(false);
    expect(screen.getByText('modal.settings.speak_on_tap_note')).toBeTruthy();
    cleanup();
    start(5, 5);
    expect(screen.queryByRole('switch', { name: 'modal.settings.speak_on_tap' })).toBeNull();
  });

  it('See all steps opens the map', () => {
    const { onSeeAllSteps } = start(2, 2);
    fireEvent.click(screen.getByRole('button', { name: 'learning.see_all' }));
    expect(onSeeAllSteps).toHaveBeenCalled();
  });
});

describe('the step map', () => {
  afterEach(cleanup);

  const map = (enabled = true) => {
    const props = { onOpenStep: vi.fn(), onMoreHelp: vi.fn(), onShare: vi.fn(), onToggleEnabled: vi.fn(), onEditFavorites: vi.fn(), onHowItWorks: vi.fn(), onClose: vi.fn() };
    render(<StepMap isOpen current={3} enabled={enabled} t={t} {...props} />);
    return props;
  };

  it('lists 6 steps, marks the current one, and opens any step', () => {
    const { onOpenStep } = map();
    const rows = screen.getAllByRole('button').filter(b => b.getAttribute('data-step'));
    expect(rows).toHaveLength(6);
    expect(rows[2].getAttribute('aria-current')).toBe('step');
    fireEvent.click(rows[0]);
    expect(onOpenStep).toHaveBeenCalledWith(1);
  });

  it('opens the how-it-works guide again at any time', () => {
    const { onHowItWorks } = map();
    fireEvent.click(screen.getByRole('button', { name: 'learning.intro1.title' }));
    expect(onHowItWorks).toHaveBeenCalled();
  });

  it('lets the parent change favorites at any time', () => {
    const { onEditFavorites } = map();
    fireEvent.click(screen.getByRole('button', { name: 'learning.edit_favorites' }));
    expect(onEditFavorites).toHaveBeenCalled();
  });

  it('has more help, share, and turn off or on', () => {
    const p = map();
    fireEvent.click(screen.getByRole('button', { name: 'learning.more_help' }));
    fireEvent.click(screen.getByRole('button', { name: 'learning.share_guide' }));
    fireEvent.click(screen.getByRole('button', { name: 'learning.turn_off' }));
    expect(p.onMoreHelp).toHaveBeenCalled();
    expect(p.onShare).toHaveBeenCalled();
    expect(p.onToggleEnabled).toHaveBeenCalled();
    cleanup();
    map(false);
    expect(screen.getByRole('button', { name: 'learning.turn_on' })).toBeTruthy();
  });
});

describe('help pages', () => {
  afterEach(cleanup);

  it('list help, break, no, wait and paper backup, and open one', () => {
    render(<HelpPages isOpen onClose={vi.fn()} t={t} />);
    for (const h of ['help', 'break', 'no', 'wait', 'backup'])
      expect(screen.getByRole('button', { name: `learning.help_${h}.title` })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'learning.help_wait.title' }));
    expect(screen.getByText('learning.help_wait.body')).toBeTruthy();
  });
});

describe('the step badge in the header', () => {
  afterEach(() => { cleanup(); for (const k of Object.keys(ctx)) delete ctx[k]; });

  beforeEach(() => installMemoryStorage());

  const header = (isEditMode: boolean, learning: unknown) => {
    Object.assign(ctx, { isEditMode, learning, t, boardHistory: [], setStepMapOpen: vi.fn() });
    render(<Header />);
  };

  it('shows only in parent mode with learning on, and opens the map', () => {
    header(true, { enabled: true, step: 3, favoriteIds: [], choiceCount: 2, shuffle: true });
    fireEvent.click(screen.getByRole('button', { name: 'learning.badge' }));
    expect(ctx.setStepMapOpen).toHaveBeenCalledWith(true);
  });

  it('is hidden in child mode and when learning is off', () => {
    header(false, { enabled: true, step: 3, favoriteIds: [], choiceCount: 2, shuffle: true });
    expect(screen.queryByRole('button', { name: 'learning.badge' })).toBeNull();
    cleanup();
    header(true, { enabled: false, step: 3, favoriteIds: [], choiceCount: 2, shuffle: true });
    expect(screen.queryByRole('button', { name: 'learning.badge' })).toBeNull();
  });
});
