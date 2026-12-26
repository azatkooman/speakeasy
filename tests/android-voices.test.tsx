// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { render, fireEvent, cleanup, screen } from '@testing-library/react';
import type { AppSettings } from '../types';

/**
 * On Android the voice list in Settings was always empty. It asked the web view
 * for the voices, and Android's web view has no speech at all: `speechSynthesis`
 * does not exist there. The app now asks Android itself.
 */
let platform = 'android';
const getVoices = vi.fn();
const openSettings = vi.fn(async () => undefined);
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => platform !== 'web', getPlatform: () => platform, convertFileSrc: (p: string) => p },
  registerPlugin: () => ({ getVoices, openSettings }),
}));
vi.mock('@capgo/capacitor-speech-synthesis', () => ({ SpeechSynthesis: { speak: vi.fn(), cancel: vi.fn() } }));
vi.mock('@capacitor/filesystem', () => ({ Filesystem: {}, Directory: {}, Encoding: {} }));
vi.mock('@capacitor/share', () => ({ Share: {} }));
vi.mock('../contexts/SpeakEasyContext.tsx', () => ({
  useSpeakEasy: () => new Proxy({ profiles: [], boards: [], currentProfileId: 'p1' } as Record<string, unknown>,
    { get: (o, k: string) => (k in o ? o[k] : (o[k] = vi.fn())) }),
}));

const settings = { language: 'en', voiceRate: 1, voicePitch: 1, gridColumns: 'medium', maxSentenceLength: 0, autoClearSentence: false } as unknown as AppSettings;
const show = async (extra: Partial<AppSettings> = {}, onUpdateSettings = vi.fn()) => {
  const { default: SettingsModal } = await import('../components/SettingsModal');
  await act(async () => {
    render(<SettingsModal isOpen onClose={vi.fn()} settings={{ ...settings, ...extra }} onUpdateSettings={onUpdateSettings}
      onUpdateGridSize={vi.fn()} railShown onUpdateShowRail={vi.fn()} onOpenLearning={vi.fn()} t={(k: string) => k} />);
  });
};
const options = () => [...document.querySelectorAll<HTMLOptionElement>('#voice-language option')].map(o => [o.value, o.textContent]);
const button = () => screen.queryByRole('button', { name: 'modal.settings.voices_on_device', hidden: true });

describe('voices on Android', () => {
  beforeEach(() => {
    vi.resetModules();
    platform = 'android';
    getVoices.mockReset().mockResolvedValue({ voices: [
      { id: 'ru-ru-x-rud-local', lang: 'ru-RU' }, { id: 'kk-kz-x-kkf-local', lang: 'kk-KZ' }, { id: 'ru-ru-x-rue-local', lang: 'ru-RU' },
    ] });
    openSettings.mockClear();
  });
  afterEach(cleanup);

  it('lists each language once, by its name', async () => {
    await show();
    expect(options()).toEqual([
      ['', 'modal.settings.voice_language_default'],
      ['kk-KZ', 'kk-KZ — Kazakh (Kazakhstan)'],
      ['ru-RU', 'ru-RU — Russian (Russia)'],
    ]);
  });

  it('opens the device’s own voice settings, and reads the list again on return', async () => {
    await show();
    fireEvent.click(button()!);
    expect(openSettings).toHaveBeenCalledTimes(1);
    getVoices.mockResolvedValue({ voices: [{ id: 'de', lang: 'de-DE' }] });
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(options().map(o => o[0])).toEqual(['', 'de-DE']);
  });

  it('keeps showing the chosen language when its voice is gone, instead of a blank', async () => {
    await show({ speechVoiceLang: 'fi-FI' });
    const select = document.querySelector<HTMLSelectElement>('#voice-language')!;
    expect(select.value).toBe('fi-FI');
  });

  it('an old app without the Android part shows an empty list, not an error', async () => {
    getVoices.mockRejectedValue(new Error('not implemented'));
    await show();
    expect(options()).toHaveLength(1);
    expect(screen.getByText('modal.settings.voice_language_none')).toBeTruthy();
  });

  it('there is no such button on iPhone, where an app cannot open those settings', async () => {
    platform = 'ios';
    await show();
    expect(button()).toBeNull();
    expect(getVoices).not.toHaveBeenCalled();
  });
});
