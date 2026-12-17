// @vitest-environment happy-dom
import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { render, cleanup, screen, fireEvent, configure } from '@testing-library/react';
import type { AACItem, AppSettings } from '../types';
import { DEFAULT_LEARNING, shouldOfferLearning } from '../utils/learning';

// Dialog marks the app root inert and aria-hidden while open; see learning-steps-ui.test.tsx.
configure({ defaultHidden: true });

vi.mock('../contexts/SpeakEasyContext.tsx', () => ({
  useSpeakEasy: () => new Proxy({ profiles: [], boards: [], currentProfileId: 'p1' } as Record<string, unknown>,
    { get: (o, k: string) => (k in o ? o[k] : (o[k] = vi.fn())) }),
}));

import LearningQuestion from '../components/learning/LearningQuestion';
import Walkthrough from '../components/learning/Walkthrough';
import FavoritesPicker from '../components/learning/FavoritesPicker';
import LearningOfferCard from '../components/learning/LearningOfferCard';
import SettingsModal from '../components/SettingsModal';

const t = (k: string) => k;
const card = (id: string, label = id): AACItem => ({ id, profileId: 'p1', boardId: 'b1', label, imageUrl: '', category: 'root', createdAt: 0 });
const cards = ['apple', 'ball', 'cake', 'drum', 'egg', 'fish', 'grape'].map(l => card(l));

describe('the question after creating a profile', () => {
  afterEach(cleanup);

  it('asks about the child by name; No only says no', () => {
    const onYes = vi.fn(); const onNo = vi.fn();
    render(<LearningQuestion isOpen childName="Ada" onYes={onYes} onNo={onNo} t={(k: string) => (k === 'learning.question' ? 'Is {name} new?' : k)} />);
    expect(screen.getByText('Is Ada new?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'learning.question_no' }));
    expect(onNo).toHaveBeenCalled();
    expect(onYes).not.toHaveBeenCalled();
  });

  it('Yes calls onYes', () => {
    const onYes = vi.fn();
    render(<LearningQuestion isOpen childName="Ada" onYes={onYes} onNo={vi.fn()} t={t} />);
    fireEvent.click(screen.getByRole('button', { name: 'learning.question_yes' }));
    expect(onYes).toHaveBeenCalled();
  });
});

describe('the walkthrough', () => {
  afterEach(cleanup);

  const walk = (extra: Partial<React.ComponentProps<typeof Walkthrough>> = {}) => {
    const onFinish = vi.fn();
    render(<Walkthrough isOpen childName="Ada" cards={cards} initialFavoriteIds={[]} onMakeCard={vi.fn()}
      onFinish={onFinish} onClose={vi.fn()} t={t} {...extra} />);
    return onFinish;
  };

  it('does not close on Escape or a tap outside, only on Close', () => {
    const onClose = vi.fn();
    walk({ onClose });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(document.querySelector('.absolute.inset-0[aria-hidden="true"]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('goes through the pages with Next and Back', () => {
    walk();
    expect(screen.getByText('learning.intro1.title')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'learning.next' }));
    expect(screen.getByText('learning.intro2.title')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'learning.back' }));
    expect(screen.getByText('learning.intro1.title')).toBeTruthy();
  });

  it('page 4 names all six steps', () => {
    walk();
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: 'learning.next' }));
    for (let s = 1; s <= 6; s++) expect(screen.getByText(`learning.step${s}.name`)).toBeTruthy();
  });

  it('Skip jumps to favorites, and Finish needs at least one pick', () => {
    const onFinish = walk();
    fireEvent.click(screen.getByRole('button', { name: 'learning.skip' }));
    expect(screen.getByText('learning.pick_title')).toBeTruthy();
    const finish = screen.getByRole('button', { name: 'learning.finish' });
    expect((finish as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'cake' }));
    fireEvent.click(screen.getByRole('button', { name: 'apple' }));
    fireEvent.click(screen.getByRole('button', { name: 'learning.finish' }));
    expect(onFinish).toHaveBeenCalledWith(['cake', 'apple']);
  });

  it('changing favorites later says Save, not Start step 1', () => {
    const onFinish = walk({ startOnFavorites: true, isRepick: true, initialFavoriteIds: ['ball'] });
    expect(screen.queryByRole('button', { name: 'learning.finish' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'learning.save' }));
    expect(onFinish).toHaveBeenCalledWith(['ball']);
  });

  it('can open straight on favorites with the current picks', () => {
    const onFinish = walk({ startOnFavorites: true, initialFavoriteIds: ['ball'] });
    fireEvent.click(screen.getByRole('button', { name: 'learning.finish' }));
    expect(onFinish).toHaveBeenCalledWith(['ball']);
  });
});

describe('the favorites picker', () => {
  afterEach(cleanup);

  it('stops at 5 picks', () => {
    const onChange = vi.fn();
    render(<FavoritesPicker cards={cards} selectedIds={['apple', 'ball', 'cake', 'drum', 'egg']} onChange={onChange} onMakeCard={vi.fn()} t={t} />);
    fireEvent.click(screen.getByRole('button', { name: 'fish' }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'apple' }));
    expect(onChange).toHaveBeenCalledWith(['ball', 'cake', 'drum', 'egg']);
  });

  it('filters by search and can make a new card', () => {
    const onMakeCard = vi.fn();
    render(<FavoritesPicker cards={cards} selectedIds={[]} onChange={vi.fn()} onMakeCard={onMakeCard} t={t} />);
    fireEvent.change(screen.getByRole('searchbox', { name: 'learning.search' }), { target: { value: 'gr' } });
    expect(screen.getByRole('button', { name: 'grape' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'apple' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'learning.make_card' }));
    expect(onMakeCard).toHaveBeenCalled();
  });
});

describe('the offer for families who already use the app', () => {
  afterEach(cleanup);

  const base = { voicePitch: 1, voiceRate: 1, gridColumns: 'medium', language: 'en', maxSentenceLength: 0, autoClearSentence: false } as AppSettings;

  it('shows once, in parent mode, to a child without learning steps', () => {
    expect(shouldOfferLearning(base, true)).toBe(true);
    expect(shouldOfferLearning(base, false)).toBe(false);
    expect(shouldOfferLearning({ ...base, learningOffered: true }, true)).toBe(false);
    expect(shouldOfferLearning({ ...base, learning: DEFAULT_LEARNING }, true)).toBe(false);
  });

  it('has Open guide and Not now', () => {
    const onOpen = vi.fn(); const onLater = vi.fn();
    render(<LearningOfferCard onOpen={onOpen} onLater={onLater} t={t} />);
    fireEvent.click(screen.getByRole('button', { name: 'learning.offer_open' }));
    fireEvent.click(screen.getByRole('button', { name: 'learning.offer_later' }));
    expect(onOpen).toHaveBeenCalled();
    expect(onLater).toHaveBeenCalled();
  });
});

describe('Settings', () => {
  afterEach(cleanup);

  it('has a Learning steps row', () => {
    const onOpenLearning = vi.fn();
    const settings = { language: 'en', voiceRate: 1, voicePitch: 1, gridColumns: 'medium', maxSentenceLength: 0, autoClearSentence: false } as unknown as AppSettings;
    render(<SettingsModal isOpen onClose={vi.fn()} settings={settings} onUpdateSettings={vi.fn()} onUpdateGridSize={vi.fn()}
      railShown onUpdateShowRail={vi.fn()} onOpenLearning={onOpenLearning} t={t} />);
    fireEvent.click(screen.getByRole('button', { name: /learning\.settings_row/ }));
    expect(onOpenLearning).toHaveBeenCalled();
  });
});
