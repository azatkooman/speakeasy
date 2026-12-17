// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, screen } from '@testing-library/react';
import SettingsModal from '../components/SettingsModal';
import type { AppSettings } from '../types';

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
});
