// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, screen } from '@testing-library/react';
import SettingsModal from '../components/SettingsModal';
import type { AppSettings } from '../types';
import { DEFAULT_LEARNING } from '../utils/learning';

// Anything SettingsModal reads from the app context is a no-op here.
vi.mock('../contexts/SpeakEasyContext.tsx', () => ({
  useSpeakEasy: () => new Proxy({ profiles: [], boards: [], currentProfileId: 'p1' } as Record<string, unknown>,
    { get: (o, k: string) => (k in o ? o[k] : (o[k] = vi.fn())) }),
}));

const settings = { language: 'en', voiceRate: 1, voicePitch: 1, gridColumns: 'medium', maxSentenceLength: 0, autoClearSentence: false } as unknown as AppSettings;

const open = (railShown: boolean, onUpdateShowRail = vi.fn()) =>
  render(
    <SettingsModal isOpen onClose={vi.fn()} settings={settings} onUpdateSettings={vi.fn()}
      onUpdateGridSize={vi.fn()} railShown={railShown} onUpdateShowRail={onUpdateShowRail} onOpenLearning={vi.fn()} t={(k: string) => k} />,
  );

describe('the side column switch in Settings', () => {
  afterEach(cleanup);

  it('shows the side column as on, and turns it off when pressed', () => {
    const onUpdateShowRail = vi.fn();
    open(true, onUpdateShowRail);
    const sw = screen.getByRole('switch', { name: 'modal.settings.show_rail', hidden: true });
    expect(sw.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(sw);
    expect(onUpdateShowRail).toHaveBeenCalledWith(false);
  });

  it('follows the board it is given, so switching boards shows that board', () => {
    const onUpdateShowRail = vi.fn();
    const view = open(true, onUpdateShowRail);
    view.rerender(
      <SettingsModal isOpen onClose={vi.fn()} settings={settings} onUpdateSettings={vi.fn()}
        onUpdateGridSize={vi.fn()} railShown={false} onUpdateShowRail={onUpdateShowRail} onOpenLearning={vi.fn()} t={(k: string) => k} />,
    );
    const sw = screen.getByRole('switch', { name: 'modal.settings.show_rail', hidden: true });
    expect(sw.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(sw);
    expect(onUpdateShowRail).toHaveBeenCalledWith(true);
  });

  it('learning steps 1 to 4 pick the card size, so both layout controls give way to one line', () => {
    const withStep = (step: 1 | 4 | 5, enabled = true) => {
      cleanup();
      render(
        <SettingsModal isOpen onClose={vi.fn()} settings={{ ...settings, learning: { ...DEFAULT_LEARNING, enabled, step } }}
          onUpdateSettings={vi.fn()} onUpdateGridSize={vi.fn()} railShown onUpdateShowRail={vi.fn()}
          onOpenLearning={vi.fn()} t={(k: string) => k} />,
      );
      return {
        note: !!screen.queryByText('modal.settings.grid_learning'),
        size: !!screen.queryByText('modal.settings.grid_large'),
        rail: !!screen.queryByText('modal.settings.show_rail'),
      };
    };
    expect(withStep(1)).toEqual({ note: true, size: false, rail: false });
    expect(withStep(4)).toEqual({ note: true, size: false, rail: false });
    expect(withStep(5)).toEqual({ note: false, size: true, rail: true });
    expect(withStep(1, false)).toEqual({ note: false, size: true, rail: true });
  });
});

describe('the privacy policy in Settings', () => {
  afterEach(cleanup);

  it('is a link that opens outside the app', () => {
    open(true);
    const link = screen.getByRole('link', { name: 'modal.settings.privacy', hidden: true });
    expect(link.getAttribute('href')).toMatch(/^https:\/\/.+\/privacy\/$/);
    expect(link.getAttribute('target')).toBe('_blank');
  });
});
