// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, act, cleanup, screen } from '@testing-library/react';
import WordFormsModal from '../components/WordFormsModal';

vi.mock('../contexts/SpeakEasyContext.tsx', () => ({
  useSpeakEasy: () => new Proxy({ settings: { language: 'en' } } as Record<string, unknown>,
    { get: (o, k: string) => (k in o ? o[k] : (o[k] = vi.fn())) }),
}));

/**
 * Each word form is a row of its own, so in row-column scanning the first
 * stage is all a switch user sees. It used to show no highlight at all there.
 */

const card = { id: 'go', profileId: 'p1', boardId: 'b1', label: 'go', imageUrl: '', category: 'root', createdAt: 1, forms: ['went', 'going'] };
const press = (key: string) =>
  act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });

afterEach(cleanup);

describe('word forms under row scanning', () => {
  const open = () => render(
    <WordFormsModal card={card} baseLabel="go" onClose={vi.fn()} onChoose={vi.fn()}
      scanSettings={{ mode: 'rowColumn', rateMs: 1200, auto: false }} t={(k: string) => k} />);

  it('shows the highlight on the current row in the first stage', () => {
    open();
    expect(screen.getByText('go').className).toContain('ring-sky-500');
    expect(screen.getByText('went').className).not.toContain('ring-sky-500');
    press('1');
    expect(screen.getByText('went').className).toContain('ring-sky-500');
  });

  it('highlights Close when its row is current', () => {
    open();
    press('1'); press('1'); press('1');
    expect(screen.getByLabelText('common.cancel').className).toContain('ring-sky-500');
  });
});
