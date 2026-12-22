// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, screen, waitFor } from '@testing-library/react';
import type { AppSettings } from '../types';

/**
 * What a parent is told after saving a backup.
 *
 * The first iPad test ended with a saved backup nobody could find: the message
 * said "saved" but not where, and it appeared below the visible part of
 * Settings.
 */
const env = vi.hoisted(() => ({
  native: true,
  share: vi.fn(),
  exportCurrentProfile: vi.fn(),
  importProfileFile: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => env.native } }));
vi.mock('@capacitor/share', () => ({ Share: { share: env.share } }));
vi.mock('@capacitor/filesystem', () => ({
  Filesystem: { writeFile: vi.fn(async () => ({ uri: 'file:///cache/b.json' })) },
  Directory: { Cache: 'CACHE', Data: 'DATA' },
  Encoding: { UTF8: 'utf8' },
}));
vi.mock('../contexts/SpeakEasyContext.tsx', () => ({
  useSpeakEasy: () => ({
    settings: { language: 'en' }, profiles: [], boards: [],
    addStarterVocabulary: vi.fn(), exportCurrentProfile: env.exportCurrentProfile, importProfileFile: env.importProfileFile,
  }),
}));

describe('where the backup went', () => {
  const savedTo = async (activityType: string | undefined) => {
    env.share.mockResolvedValueOnce({ activityType });
    const { saveTextFile } = await import('../utils/fileTransfer');
    return saveTextFile('b.json', '{}');
  };

  it('tells the Files app, another app, and unknown apart', async () => {
    expect(await savedTo('com.apple.DocumentManagerUICore.SaveToFiles')).toBe('files');
    expect(await savedTo('ph.telegra.Telegraph.Share')).toBe('app');
    expect(await savedTo('com.google.android.apps.docs')).toBe('app');
    expect(await savedTo('')).toBe('unknown');
    expect(await savedTo(undefined)).toBe('unknown');
  });

  it('knows that Copy saves nothing', async () => {
    expect(await savedTo('com.apple.UIKit.activity.CopyToPasteboard')).toBe('clipboard');
  });
});

describe('the message in Settings', () => {
  const scrolled = vi.fn();
  beforeEach(() => { scrolled.mockClear(); Element.prototype.scrollIntoView = scrolled; });
  afterEach(cleanup);

  const settings = { language: 'en', voiceRate: 1, voicePitch: 1, gridColumns: 'medium', maxSentenceLength: 0, autoClearSentence: false } as unknown as AppSettings;
  const view = async (t: (k: string) => string) => {
    const { default: SettingsModal } = await import('../components/SettingsModal');
    return (
      <SettingsModal isOpen onClose={vi.fn()} settings={settings} onUpdateSettings={vi.fn()} onUpdateGridSize={vi.fn()}
        railShown onUpdateShowRail={vi.fn()} onOpenLearning={vi.fn()} t={t} />
    );
  };
  const save = async (savedTo: string) => {
    env.exportCurrentProfile.mockResolvedValueOnce({ filename: 'speakeasy-ada.json', bytes: 2048, missingAssets: 0, savedTo });
    render(await view(k => k));
    fireEvent.click(screen.getByText('modal.settings.export'));
  };

  it.each([
    ['files', 'modal.settings.export_files'],
    ['app', 'modal.settings.export_sent'],
    ['unknown', 'modal.settings.export_saved'],
  ])('after saving to %s it says so, names the file, and scrolls into view', async (to, key) => {
    await save(to);
    const note = await screen.findByRole('status', { hidden: true });
    expect(note.textContent).toContain(key);
    expect(note.textContent).toContain('speakeasy-ada.json');
    await waitFor(() => expect(scrolled.mock.contexts).toContain(note));
  });

  it('after Copy it says nothing was saved yet, as a warning', async () => {
    await save('clipboard');
    const alert = await screen.findByRole('alert', { hidden: true });
    expect(alert.textContent).toContain('modal.settings.export_not_saved');
    expect(screen.queryByRole('status', { hidden: true })).toBeNull();
    await waitFor(() => expect(scrolled.mock.contexts).toContain(alert));
  });

  it('the restore message is shown in the restored child’s language', async () => {
    env.importProfileFile.mockResolvedValueOnce({ name: 'Ada', items: 92, categories: 8, boards: 1 });
    const r = render(await view(k => `en:${k}`));
    const input = document.querySelector('input[type="file"]')!;
    fireEvent.change(input, { target: { files: [new File(['{}'], 'b.json')] } });
    await screen.findByRole('status', { hidden: true });
    r.rerender(await view(k => `ru:${k}`));
    const text = screen.getByRole('status', { hidden: true }).textContent!;
    expect(text).toContain('ru:modal.settings.import_done');
    expect(text).toContain('Ada');
  });
});
