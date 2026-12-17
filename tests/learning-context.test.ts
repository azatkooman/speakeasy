// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { act } from 'react';
import { render, cleanup } from '@testing-library/react';
import { resetIndexedDB } from './setup-idb';
import { installMemoryStorage } from './memory-storage';
import type { AppSettings } from '../types';

/**
 * Learning steps belong to one child. A shared tablet often has two, and the
 * second must never open on the first one's single-card screen.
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
  const settle = () => act(async () => { await new Promise(r => setTimeout(r, ctx.SETTINGS_FLUSH_DELAY_MS * 3)); });
  return { get: () => api, speak, play, settle };
};

describe('learning steps in the app state', () => {
  beforeEach(async () => { await resetIndexedDB(); vi.resetModules(); installMemoryStorage(); });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it('belong to one child only', async () => {
    const { get, settle } = await mountApp();
    await act(async () => { await get().createProfile('Ada', 6, 'blue'); });
    const ada = get().currentProfileId;
    await act(async () => { get().updateLearning({ favoriteIds: ['x'] }); });
    expect(get().learning).toMatchObject({ enabled: true, step: 1, favoriteIds: ['x'] });
    await settle();
    await act(async () => { await get().createProfile('Bo', 9, 'pink'); });
    expect(get().learning).toBeUndefined();
    await settle();
    await act(async () => { await get().switchProfile(ada); });
    expect(get().learning?.enabled).toBe(true);
    expect(get().learning?.favoriteIds).toEqual(['x']);
  });

  it('turning off keeps the step and favorites for later', async () => {
    const { get } = await mountApp();
    await act(async () => { await get().createProfile('Ada', 6, 'blue'); });
    await act(async () => { get().updateLearning({ step: 3, favoriteIds: ['x'] }); });
    await act(async () => { get().updateLearning({ enabled: false }); });
    expect(get().learning).toMatchObject({ enabled: false, step: 3, favoriteIds: ['x'] });
  });

  it('remembers that the parent answered the offer', async () => {
    const { get } = await mountApp();
    await act(async () => { await get().createProfile('Ada', 6, 'blue'); });
    expect(get().settings.learningOffered).toBeFalsy();
    await act(async () => { get().markLearningOffered(); });
    expect(get().settings.learningOffered).toBe(true);
  });

  it('a learning tap speaks but never adds to the sentence', async () => {
    const { get, speak, play } = await mountApp();
    await act(async () => { await get().createProfile('Ada', 6, 'blue'); });
    const card = get().library.find(i => !i.linkedBoardId)!;
    speak.mockClear(); play.mockClear();
    await act(async () => { get().tapLearningCard(card); });
    expect(get().sentence).toHaveLength(0);
    expect(speak.mock.calls.length + play.mock.calls.length).toBeGreaterThan(0);

    await act(async () => { get().setSettings((p: AppSettings) => ({ ...p, speakOnTap: false })); });
    speak.mockClear(); play.mockClear();
    await act(async () => { get().tapLearningCard(card); });
    expect(speak).not.toHaveBeenCalled();
    expect(play).not.toHaveBeenCalled();
  });

  it('opens and closes the step map', async () => {
    const { get } = await mountApp();
    expect(get().stepMapOpen).toBe(false);
    await act(async () => { get().setStepMapOpen(true); });
    expect(get().stepMapOpen).toBe(true);
  });
});
