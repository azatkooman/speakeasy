// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, act, cleanup } from '@testing-library/react';
import { BoardPage } from '../pages/BoardPage';

vi.mock('@capacitor/haptics', () => ({
  Haptics: { impact: vi.fn(() => Promise.resolve()) },
  ImpactStyle: { Light: 'LIGHT' },
}));

/**
 * Row scanning over the side column.
 *
 * The sentence controls and folder buttons are rows of their own, before the
 * side column. The highlight used to count side column rows from zero while
 * Select counted them after those extra rows, so a switch user saw "more" lit
 * up and got "I want". What is highlighted must be what is selected.
 */

const card = (id: string, extra: object = {}) => ({
  id, profileId: 'p1', boardId: 'b1', label: id, imageUrl: '/pictograms/1.png',
  category: 'root', createdAt: 1, ...extra,
});

let ctx: Record<string, unknown>;
const makeCtx = (extra: Record<string, unknown>) => {
  const known: Record<string, unknown> = {
    gridItems: [card('a')],
    gridCells: [card('a'), null, null],
    grid: { cols: 3, rows: 1 },
    coreItems: [card('yes', { isCore: true }), card('no', { isCore: true })],
    sentence: [card('x')], categories: [], breadcrumbs: [], profiles: [{ id: 'p1' }], boards: [],
    vocabulary: [], searchResults: [], library: {},
    settings: { language: 'en', selectionMode: 'release', scan: { mode: 'rowColumn', rateMs: 1200, auto: false } },
    isEditMode: false, isSearchActive: false, currentFolderId: 'root', currentProfileId: 'p1',
    currentBoardId: 'b1', previewItemId: null, searchQuery: '', isPlaying: false, activeIndex: -1,
    stepMapOpen: false, learning: undefined,
    t: (k: string) => k,
    selectItem: vi.fn(),
    ...extra,
  };
  return new Proxy(known, { get: (o, k: string) => (k in o ? o[k] : (o[k] = vi.fn())) });
};

vi.mock('../contexts/SpeakEasyContext.tsx', () => ({ useSpeakEasy: () => ctx }));

const press = (key: string) =>
  act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });

/** Ids of the side column cells currently showing the row highlight. */
const highlightedRail = () =>
  [...document.querySelectorAll<HTMLElement>('[data-drop-zone="rail"]')]
    .filter(el => el.className.includes('ring-sky-500/60'))
    .map(el => el.textContent?.trim());

/** Step to the first side column row, then select until a word is picked. */
const scanToFirstRailWord = (extraRows: number) => {
  for (let i = 0; i < extraRows; i++) press('1');
};

afterEach(cleanup);

describe('row scanning over the side column', () => {
  it('highlights the word it will select when the sentence has words', () => {
    ctx = makeCtx({});
    render(<BoardPage />);
    scanToFirstRailWord(1); // past the sentence controls row
    expect(highlightedRail()).toEqual(['yes']);
    press('Enter');
    if ((ctx.selectItem as ReturnType<typeof vi.fn>).mock.calls.length === 0) press('Enter');
    expect((ctx.selectItem as ReturnType<typeof vi.fn>).mock.calls[0][0].id).toBe('yes');
  });

  it('also lines up inside a folder, with the folder buttons as an extra row', () => {
    ctx = makeCtx({ currentFolderId: 'f1' });
    render(<BoardPage />);
    scanToFirstRailWord(2); // sentence controls, then back/home
    expect(highlightedRail()).toEqual(['yes']);
    press('Enter');
    if ((ctx.selectItem as ReturnType<typeof vi.fn>).mock.calls.length === 0) press('Enter');
    expect((ctx.selectItem as ReturnType<typeof vi.fn>).mock.calls[0][0].id).toBe('yes');
  });

  it('highlights nothing in the side column while the controls row is current', () => {
    ctx = makeCtx({});
    render(<BoardPage />);
    expect(highlightedRail()).toEqual([]);
  });
});

describe('row stage highlight above the side column', () => {
  const lit = () => document.querySelectorAll('button[class*="ring-sky-500 ring-offset-2"]').length;

  it('lights the sentence controls while their row is current', () => {
    ctx = makeCtx({});
    render(<BoardPage />);
    expect(lit()).toBe(3); // Speak, Delete, Clear
  });

  it('lights Back and Home while the folder row is current', () => {
    ctx = makeCtx({ currentFolderId: 'f1' });
    render(<BoardPage />);
    press('1');
    expect(lit()).toBe(2);
  });
});

describe('choosing a word form', () => {
  const go = card('go', { forms: ['went'], audioUrl: 'data:audio/mp4;base64,AA' });
  const choose = (text: string) => {
    ctx = makeCtx({ gridItems: [go], gridCells: [go, null, null], sentence: [], settings: { language: 'en', selectionMode: 'release' } });
    const view = render(<BoardPage />);
    act(() => { (view.getByLabelText('forms.title: go') as HTMLButtonElement).click(); });
    act(() => { (view.getAllByText(text).find(el => el.tagName === 'BUTTON') as HTMLButtonElement).click(); });
    return (ctx.selectItem as ReturnType<typeof vi.fn>).mock.calls.at(-1)?.[0];
  };

  it('says the chosen form, not the base word recording', () => {
    const picked = choose('went');
    expect(picked).toMatchObject({ id: 'go', label: 'went', textToSpeak: 'went' });
    expect(picked.audioUrl).toBeUndefined();
  });

  it('the base word keeps its own recording', () => {
    const picked = choose('go');
    expect(picked.audioUrl).toBe('data:audio/mp4;base64,AA');
  });
});
