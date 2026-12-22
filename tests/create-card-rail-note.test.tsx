// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup, screen, fireEvent } from '@testing-library/react';
import CreateCardModal from '../components/CreateCardModal';

// Anything the editor reads from the app context is a no-op here.
vi.mock('../contexts/SpeakEasyContext.tsx', () => ({
  useSpeakEasy: () => new Proxy({ settings: { language: 'en' } } as Record<string, unknown>,
    { get: (o, k: string) => (k in o ? o[k] : (o[k] = vi.fn())) }),
}));

const open = (railShown?: boolean) =>
  render(
    <CreateCardModal isOpen onClose={vi.fn()} onSave={vi.fn()} t={(k: string) => k} language="en"
      voiceRate={1} voicePitch={1} railShown={railShown} />,
  );

describe('the card editor when the side column is hidden', () => {
  afterEach(cleanup);

  it('says the side column is hidden, so a pinned card does not just vanish', () => {
    open(false);
    expect(screen.queryByText('modal.create.core_hidden')).not.toBeNull();
  });

  it('says nothing when the side column is shown', () => {
    open();
    expect(screen.queryByText('modal.create.core_hidden')).toBeNull();
    cleanup();
    open(true);
    expect(screen.queryByText('modal.create.core_hidden')).toBeNull();
  });
});

describe('the color picker in the card editor', () => {
  afterEach(cleanup);

  it('names the chosen color once, in full, and offers all nine', () => {
    open();
    expect(document.querySelectorAll('button[aria-label^="fitzgerald."]')).toHaveLength(9);
    fireEvent.click(screen.getByLabelText('fitzgerald.verbs'));
    expect(document.body.textContent!.split('fitzgerald.verbs:').length - 1).toBe(1);
    expect(document.body.textContent!.match(/fitzgerald\.verbs(?!_desc)/g)).toHaveLength(1);
  });
});
