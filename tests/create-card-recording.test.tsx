// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup, screen, fireEvent, act } from '@testing-library/react';
import CreateCardModal from '../components/CreateCardModal';

/**
 * Recordings in the card editor.
 *
 * Three ways a parent's recording went wrong: a clip recorded on one card and
 * thrown away was saved onto the next card edited; Save during recording
 * stored the card with no recording at all; and the editor closed before the
 * card was written, so a failed save looked like a successful one.
 */

vi.mock('../contexts/SpeakEasyContext.tsx', () => ({
  useSpeakEasy: () => new Proxy({ settings: { language: 'en' } } as Record<string, unknown>,
    { get: (o, k: string) => (k in o ? o[k] : (o[k] = vi.fn())) }),
}));

// The real recorder needs a microphone; this one is driven by two buttons.
vi.mock('../components/AudioRecorder.tsx', () => ({
  default: (p: { onRecordingComplete: (b: Blob | null) => void; onRecordingStateChange?: (r: boolean) => void }) => (
    <div>
      <button onClick={() => p.onRecordingStateChange?.(true)}>stub-start</button>
      <button onClick={() => { p.onRecordingComplete(new Blob(['abc'], { type: 'audio/mp4' })); p.onRecordingStateChange?.(false); }}>stub-finish</button>
    </div>
  ),
}));

const card = (id: string) => ({
  id, profileId: 'p1', boardId: 'b1', label: id, imageUrl: '/pictograms/1.png', category: 'root', createdAt: 1,
});

const t = (k: string) => k;

type Props = Partial<React.ComponentProps<typeof CreateCardModal>>;
const base = (extra: Props) => ({
  isOpen: true, onClose: vi.fn(), onSave: vi.fn(), t, language: 'en', voiceRate: 1, voicePitch: 1, ...extra,
}) as React.ComponentProps<typeof CreateCardModal>;

const click = (text: string) => act(async () => { fireEvent.click(screen.getByText(text)); });
const saveButton = () => screen.getByText('modal.create.update').closest('button') as HTMLButtonElement;

afterEach(cleanup);

describe('recordings in the card editor', () => {
  it('a recording never carries over to another card', async () => {
    const onSave = vi.fn();
    const view = render(<CreateCardModal {...base({ editItem: card('A'), onSave })} />);
    await click('modal.create.recording');
    await click('stub-start');
    await click('stub-finish');
    // Close without saving, then edit B, which has no recording.
    view.rerender(<CreateCardModal {...base({ isOpen: false, editItem: card('A'), onSave })} />);
    view.rerender(<CreateCardModal {...base({ editItem: card('B'), onSave })} />);
    await click('modal.create.recording');
    await act(async () => { fireEvent.click(saveButton()); });
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0].audioUrl).toBeUndefined();
  });

  it('Save is disabled while recording', async () => {
    render(<CreateCardModal {...base({ editItem: card('A') })} />);
    await click('modal.create.recording');
    await click('stub-start');
    expect(saveButton().disabled).toBe(true);
    await click('stub-finish');
    expect(saveButton().disabled).toBe(false);
  });

  it('the editor closes only after the card is saved', async () => {
    let finish!: () => void;
    const onSave = vi.fn(() => new Promise<void>(r => { finish = r; }));
    const onClose = vi.fn();
    render(<CreateCardModal {...base({ editItem: card('A'), onSave, onClose })} />);
    await act(async () => { fireEvent.click(saveButton()); });
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => { fireEvent.click(saveButton()); });
    expect(onSave).toHaveBeenCalledTimes(1);
    await act(async () => { finish(); });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('stays open when the save fails', async () => {
    const onSave = vi.fn(() => Promise.reject(new Error('quota')));
    const onClose = vi.fn();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<CreateCardModal {...base({ editItem: card('A'), onSave, onClose })} />);
    await act(async () => { fireEvent.click(saveButton()); });
    expect(onClose).not.toHaveBeenCalled();
    expect(saveButton().disabled).toBe(false);
  });
});
