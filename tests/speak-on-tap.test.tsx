// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { act } from 'react';
import { render, fireEvent, cleanup, screen } from '@testing-library/react';
import { resetIndexedDB } from './setup-idb';
import { installMemoryStorage } from './memory-storage';
import type { AppSettings } from '../types';

/**
 * "Speak when a card is tapped". Off is for children learning to bring a
 * picture to a person: if the tablet answers, there is no reason to go to
 * anyone. The play button must still speak, and switch scanning and two-tap
 * preview must still speak, because those users need sound to choose.
 */

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false, convertFileSrc: (p: string) => p },
}));
vi.mock('@capacitor/filesystem', () => ({
  Filesystem: { writeFile: vi.fn(), deleteFile: vi.fn(), readFile: vi.fn(), mkdir: vi.fn() },
  Directory: { Data: 'DATA' },
  Encoding: { UTF8: 'utf8' },
}));
vi.mock('@capacitor/haptics', () => ({ Haptics: { impact: vi.fn() }, ImpactStyle: { Heavy: 'H', Light: 'L' } }));
vi.mock('@capgo/capacitor-speech-synthesis', () => ({ SpeechSynthesis: { speak: vi.fn(), stop: vi.fn() } }));

const mountApp = async () => {
  const ctx = await import('../contexts/SpeakEasyContext');
  const { voiceService } = await import('../services/voice');
  const { audioPlayer } = await import('../services/audioPlayer');
  const speak = vi.spyOn(voiceService, 'speak').mockResolvedValue(undefined as never);
  const play = vi.spyOn(audioPlayer, 'play').mockResolvedValue(undefined as never);
  let api!: ReturnType<typeof ctx.useSpeakEasy>;
  const Probe = () => { api = ctx.useSpeakEasy(); return null; };
  await act(async () => {
    render(React.createElement(ctx.SpeakEasyProvider, null, React.createElement(Probe)));
  });
  await act(async () => { await api.createProfile('Ada', 6, 'blue'); });
  const card = api.library.find(i => !i.linkedBoardId)!;
  speak.mockClear();
  play.mockClear();
  return { get: () => api, card, speak, play };
};

describe('speak on tap, on the full board', () => {
  beforeEach(async () => { await resetIndexedDB(); vi.resetModules(); installMemoryStorage(); });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it('speaks a tapped card by default', async () => {
    const { get, card, speak, play } = await mountApp();
    await act(async () => { get().selectItem(card); });
    expect(speak.mock.calls.length + play.mock.calls.length).toBeGreaterThan(0);
  });

  it('is silent when speak on tap is off, but play still speaks', async () => {
    const { get, card, speak, play } = await mountApp();
    await act(async () => { get().setSettings((p: AppSettings) => ({ ...p, speakOnTap: false })); });
    await act(async () => { get().selectItem(card); });
    expect(get().sentence).toHaveLength(1);
    expect(speak).not.toHaveBeenCalled();
    expect(play).not.toHaveBeenCalled();
    await act(async () => { await get().playSentence(); });
    expect(speak.mock.calls.length + play.mock.calls.length).toBeGreaterThan(0);
  });

  it('still speaks a tap when switch scanning is on', async () => {
    const { get, card, speak, play } = await mountApp();
    await act(async () => {
      get().setSettings((p: AppSettings) => ({ ...p, speakOnTap: false, scan: { mode: 'linear', rateMs: 1000, auto: true } }));
    });
    await act(async () => { get().selectItem(card); });
    expect(speak.mock.calls.length + play.mock.calls.length).toBeGreaterThan(0);
  });
});

describe('the speak on tap switch in Settings', () => {
  afterEach(cleanup);

  const base = { language: 'en', voiceRate: 1, voicePitch: 1, gridColumns: 'medium', maxSentenceLength: 0, autoClearSentence: false } as unknown as AppSettings;

  const open = async (settings: AppSettings, onUpdateSettings = vi.fn()) => {
    vi.doMock('../contexts/SpeakEasyContext.tsx', () => ({
      useSpeakEasy: () => new Proxy({ profiles: [], boards: [], currentProfileId: 'p1' } as Record<string, unknown>,
        { get: (o, k: string) => (k in o ? o[k] : (o[k] = vi.fn())) }),
    }));
    const { default: SettingsModal } = await import('../components/SettingsModal');
    render(
      <SettingsModal isOpen onClose={vi.fn()} settings={settings} onUpdateSettings={onUpdateSettings}
        onUpdateGridSize={vi.fn()} railShown onUpdateShowRail={vi.fn()} onOpenLearning={vi.fn()} t={(k: string) => k} />,
    );
    return onUpdateSettings;
  };

  it('is on by default and turns speak on tap off', async () => {
    const onUpdateSettings = await open(base);
    const sw = screen.getByRole('switch', { name: 'modal.settings.speak_on_tap', hidden: true });
    expect(sw.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(sw);
    expect(onUpdateSettings.mock.calls[0][0](base).speakOnTap).toBe(false);
    expect(screen.queryByText('modal.settings.speak_on_tap_note')).toBeNull();
  });

  it('shows the note when scanning keeps cards speaking', async () => {
    await open({ ...base, speakOnTap: false, scan: { mode: 'linear', rateMs: 1000, auto: true } });
    expect(screen.getByText('modal.settings.speak_on_tap_note')).toBeTruthy();
  });
});
