// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/**
 * The player behind every recorded card.
 *
 * It used to resolve on every outcome, so a recording that could not play
 * looked exactly like one that had: the card went into the sentence and
 * nothing was heard. These tests pin the contract the board relies on to fall
 * back to the voice: failure rejects, a deliberate stop resolves, and a clip is
 * never cut short while it is still playing.
 */

type Fake = {
  duration: number;
  onended: null | (() => void);
  onerror: null | ((e: unknown) => void);
  play: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
};

let instances: Fake[] = [];
let playResult: () => Promise<void>;

class FakeAudio {
  duration = NaN;
  volume = 1;
  currentTime = 0;
  onended: null | (() => void) = null;
  onerror: null | ((e: unknown) => void) = null;
  onloadedmetadata: null | (() => void) = null;
  play = vi.fn(() => playResult());
  pause = vi.fn();
  constructor(public src: string) { instances.push(this as unknown as Fake); }
}

const load = async () => {
  vi.resetModules();
  return (await import('../services/audioPlayer')).audioPlayer;
};

const state = (p: Promise<void>) => {
  const s = { value: 'pending' as 'pending' | 'resolved' | 'rejected' };
  p.then(() => { s.value = 'resolved'; }, () => { s.value = 'rejected'; });
  return s;
};

beforeEach(() => {
  vi.useFakeTimers();
  instances = [];
  playResult = () => Promise.resolve();
  (window as unknown as { AudioContext?: unknown }).AudioContext = undefined;
  (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext = undefined;
  vi.stubGlobal('Audio', FakeAudio);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('audioPlayer', () => {
  it('rejects when the recording cannot be played', async () => {
    const player = await load();
    const p = player.play('data:audio/mp4;base64,');
    const s = state(p);
    await vi.advanceTimersByTimeAsync(0);
    instances[0].onerror?.(new Event('error'));
    await vi.advanceTimersByTimeAsync(0);
    expect(s.value).toBe('rejected');
  });

  it('rejects when play() is refused', async () => {
    playResult = () => Promise.reject(new Error('NotSupportedError'));
    const player = await load();
    const s = state(player.play('data:audio/mp4;base64,AA'));
    await vi.advanceTimersByTimeAsync(0);
    expect(s.value).toBe('rejected');
  });

  it('rejects when nothing starts within 5 seconds', async () => {
    playResult = () => new Promise(() => {});
    const player = await load();
    const s = state(player.play('data:audio/mp4;base64,AA'));
    await vi.advanceTimersByTimeAsync(4900);
    expect(s.value).toBe('pending');
    await vi.advanceTimersByTimeAsync(200);
    expect(s.value).toBe('rejected');
  });

  it('a 9 second recording is not cut off at 8 seconds', async () => {
    const player = await load();
    const p = player.play('data:audio/mp4;base64,AA');
    const s = state(p);
    instances[0].duration = 9;
    await vi.advanceTimersByTimeAsync(8000);
    expect(s.value).toBe('pending');
    instances[0].onended?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(s.value).toBe('resolved');
  });

  it('stop() resolves the pending play and pauses the element', async () => {
    const player = await load();
    const s = state(player.play('data:audio/mp4;base64,AA'));
    await vi.advanceTimersByTimeAsync(0);
    player.stop();
    await vi.advanceTimersByTimeAsync(0);
    expect(s.value).toBe('resolved');
    expect(instances[0].pause).toHaveBeenCalledTimes(1);
  });

  it('stop() when nothing is playing does nothing', async () => {
    const player = await load();
    expect(() => player.stop()).not.toThrow();
  });
});
