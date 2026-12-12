// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, act, cleanup, screen } from '@testing-library/react';
import AudioRecorder from '../components/AudioRecorder';

/**
 * The microphone in the card editor.
 *
 * An empty clip used to be saved as if it were a recording, which left the
 * card silent, and closing the editor mid-recording left the microphone on.
 */

class FakeRecorder {
  static last: FakeRecorder;
  static isTypeSupported = (t: string) => t === 'audio/mp4';
  mimeType = 'audio/mp4';
  state = 'inactive';
  ondataavailable: null | ((e: { data: Blob }) => void) = null;
  onstop: null | (() => void) = null;
  constructor(public stream: unknown) { FakeRecorder.last = this; }
  start = vi.fn(() => { this.state = 'recording'; });
  stop = vi.fn(() => { this.state = 'inactive'; });
  /** What the browser does after stop(): hand over the data, then fire stop. */
  finish(bytes: number) {
    if (bytes > 0) this.ondataavailable?.({ data: new Blob([new Uint8Array(bytes)]) });
    else this.ondataavailable?.({ data: new Blob([]) });
    this.onstop?.();
  }
}

let track: { stop: ReturnType<typeof vi.fn> };

beforeEach(() => {
  track = { stop: vi.fn() };
  vi.stubGlobal('MediaRecorder', FakeRecorder);
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: vi.fn(() => Promise.resolve({ getTracks: () => [track] })) },
  });
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const t = (k: string) => k;

const setup = () => {
  const onRecordingComplete = vi.fn();
  const onRecordingStateChange = vi.fn();
  const view = render(
    <AudioRecorder t={t} onRecordingComplete={onRecordingComplete} onRecordingStateChange={onRecordingStateChange} />,
  );
  return { onRecordingComplete, onRecordingStateChange, view };
};

const start = async () => {
  await act(async () => { fireEvent.click(screen.getByLabelText('recorder.start_recording')); });
};
const stop = (bytes: number) => act(() => {
  fireEvent.click(screen.getByLabelText('a11y.stop_recording'));
  FakeRecorder.last.finish(bytes);
});

describe('AudioRecorder', () => {
  it('an empty recording is not kept', async () => {
    const { onRecordingComplete } = setup();
    await start();
    stop(0);
    for (const [arg] of onRecordingComplete.mock.calls) expect(arg).toBeNull();
    expect(screen.getByText('recorder.empty')).toBeTruthy();
  });

  it('a real recording is kept', async () => {
    const { onRecordingComplete } = setup();
    await start();
    stop(10);
    const blob = onRecordingComplete.mock.calls.at(-1)?.[0] as Blob;
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.size).toBe(10);
  });

  it('closing while recording turns the microphone off', async () => {
    const { onRecordingComplete, view } = setup();
    await start();
    view.unmount();
    expect(track.stop).toHaveBeenCalled();
    expect(onRecordingComplete).not.toHaveBeenCalled();
  });

  it('a permission that arrives after closing does not leave the microphone on', async () => {
    let grant!: (s: unknown) => void;
    (navigator.mediaDevices.getUserMedia as ReturnType<typeof vi.fn>).mockImplementation(
      () => new Promise(r => { grant = r; }));
    const { view, onRecordingStateChange } = setup();
    fireEvent.click(screen.getByLabelText('recorder.start_recording'));
    view.unmount();
    await act(async () => { grant({ getTracks: () => [track] }); });
    expect(track.stop).toHaveBeenCalled();
    expect(onRecordingStateChange).not.toHaveBeenCalledWith(true);
  });

  it('reports recording state', async () => {
    const { onRecordingStateChange } = setup();
    await start();
    expect(onRecordingStateChange).toHaveBeenLastCalledWith(true);
    stop(10);
    expect(onRecordingStateChange).toHaveBeenLastCalledWith(false);
  });

  it('a new recording clears the empty message', async () => {
    setup();
    await start();
    stop(0);
    await start();
    expect(screen.queryByText('recorder.empty')).toBeNull();
  });
});
