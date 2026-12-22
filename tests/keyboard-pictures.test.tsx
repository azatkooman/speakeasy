// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import KeyboardModal from '../components/KeyboardModal';

vi.mock('../contexts/SpeakEasyContext.tsx', () => ({ useSpeakEasy: () => ({ settings: {} }) }));

describe('keyboard suggestions', () => {
  afterEach(cleanup);
  it('show the card’s picture next to its word, and plain words without one', () => {
    const onSubmit = vi.fn();
    render(<KeyboardModal isOpen onClose={vi.fn()} language="en" t={(k: string) => k} onSubmit={onSubmit}
      vocabulary={[
        { text: 'ball', card: { id: 'c1', imageUrl: '/pictograms/1.png' } as any },
        { text: 'balloon' },
      ]} />);
    fireEvent.change(document.querySelector('input')!, { target: { value: 'bal' } });
    const chip = (name: string) => screen.getByRole('button', { name, hidden: true });
    expect(chip('ball').querySelector('img')?.getAttribute('src')).toBe('/pictograms/1.png');
    expect(chip('balloon').querySelector('img')).toBeNull();
    fireEvent.click(chip('ball'));
    expect(onSubmit).toHaveBeenCalledWith('ball');
  });
});
