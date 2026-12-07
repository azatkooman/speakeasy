// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, cleanup, screen, fireEvent } from '@testing-library/react';
import SearchOverlay from '../components/SearchOverlay';
import { BoardPage } from '../pages/BoardPage';

vi.mock('@capacitor/haptics', () => ({ Haptics: { impact: vi.fn(() => Promise.resolve()) }, ImpactStyle: { Light: 'LIGHT' } }));

const juice = { id: 'juice', profileId: 'p1', boardId: 'b1', label: 'juice', imageUrl: '/pictograms/1.png', category: 'root', createdAt: 1, isCore: true, slot: 3 };
const hit = (railHidden: boolean) => ({ id: 'juice', type: 'card' as const, label: 'juice', isCore: true, railHidden, path: [], openFolderId: 'root' });

let ctx: Record<string, unknown>;
vi.mock('../contexts/SpeakEasyContext.tsx', () => ({ useSpeakEasy: () => ctx }));
const makeCtx = () => new Proxy({
  gridItems: [], gridCells: [null, null, null], grid: { cols: 3, rows: 1 }, coreItems: [],
  sentence: [], categories: [], breadcrumbs: [], profiles: [{ id: 'p1' }], boards: [],
  vocabulary: [], searchResults: [hit(true)], library: [juice], railShown: false,
  settings: { language: 'en', selectionMode: 'release', voiceRate: 1, voicePitch: 1 },
  isEditMode: true, isSearchActive: true, currentFolderId: 'root', currentProfileId: 'p1',
  currentBoardId: 'b1', previewItemId: null, searchQuery: 'ju', isPlaying: false, activeIndex: -1,
  t: (k: string) => k,
} as Record<string, unknown>, { get: (o, k: string) => (k in o ? o[k] : (o[k] = vi.fn())) });

const overlay = (railHidden: boolean, onJump = vi.fn()) =>
  render(<SearchOverlay isOpen query="ju" onQueryChange={vi.fn()} results={[hit(railHidden)]} onJump={onJump} onClose={vi.fn()} t={(k: string) => k} />);

describe('searching for a word in a hidden side column', () => {
  beforeEach(() => { ctx = makeCtx(); });
  afterEach(cleanup);

  it('says the word is in the hidden side column', () => {
    overlay(true);
    expect(screen.queryAllByText('search.rail_hidden', { ignore: false } as any).length).toBeGreaterThan(0);
    expect(screen.queryByText('modal.create.core')).toBeNull();
  });

  it('still says "Always on screen" when the side column is shown', () => {
    overlay(false);
    expect(screen.queryByText('modal.create.core')).not.toBeNull();
    expect(screen.queryByText('search.rail_hidden')).toBeNull();
  });

  it('opens the card editor, so a parent can take the word out of the side column', () => {
    render(<BoardPage />);
    fireEvent.click(screen.getAllByText('juice', { ignore: false } as any).find(e => e.closest('button'))!.closest('button')!);
    expect(screen.queryAllByText('modal.create.core_hidden').length).toBeGreaterThan(0);
  });
});
