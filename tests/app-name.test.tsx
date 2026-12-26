// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { installMemoryStorage } from './memory-storage';
import type { AppLanguage } from '../types';

/*
 * The app is changing its name one store at a time: Sparrow on iPhone and iPad,
 * still SpeakEasy on Android and the web. See utils/appName.ts.
 */
let platform = 'web';
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => platform, isNativePlatform: () => platform !== 'web', convertFileSrc: (p: string) => p },
}));
vi.mock('@capacitor/filesystem', () => ({ Filesystem: {}, Directory: {}, Encoding: {} }));
vi.mock('@capacitor/haptics', () => ({ Haptics: { impact: vi.fn() }, ImpactStyle: {} }));

const LANGS: AppLanguage[] = ['en', 'ru', 'fr', 'es', 'de'];
const NAMED = ['app.title', 'guide.intro', 'guide.footer_disclaimer', 'guide.get_app', 'modal.settings.voice_language_desc'] as const;
const read = (p: string) => readFileSync(p, 'utf8');

describe('the name people see', () => {
  beforeEach(() => { vi.resetModules(); installMemoryStorage(); });
  afterEach(() => { cleanup(); platform = 'web'; });

  it.each([['ios', 'Sparrow', 'SpeakEasy'], ['android', 'SpeakEasy', 'Sparrow'], ['web', 'SpeakEasy', 'Sparrow']])(
    'on %s is %s in every language', async (p, name, other) => {
      platform = p;
      const { getTranslation } = await import('../services/translations');
      for (const lang of LANGS) {
        for (const key of NAMED) {
          const text = getTranslation(lang, key);
          expect(text, `${lang} ${key}`).toContain(name);
          expect(text, `${lang} ${key}`).not.toContain(other);
          expect(text, `${lang} ${key}`).not.toContain('{app}');
        }
      }
    });

  it('no text spells a name out, so none is missed when Android changes', () => {
    expect(read('services/translations.ts')).not.toMatch(/SpeakEasy|Sparrow/);
  });

  it('the header shows the sparrow on iPhone and the S elsewhere', async () => {
    vi.doMock('../contexts/SpeakEasyContext.tsx', () => ({
      useSpeakEasy: () => ({ boardHistory: [], isEditMode: false, t: (k: string) => k }),
    }));
    const show = async (p: string) => {
      platform = p;
      const { Header } = await import('../components/Header');
      const { container } = render(<Header />);
      const logo = container.querySelector('[data-app-logo]')!;
      const seen = [logo.getAttribute('src'), logo.textContent];
      cleanup();
      return seen;
    };
    expect(await show('ios')).toEqual(['/icons/sparrow.svg', '']);
    expect(await show('android')).toEqual([null, 'S']);
    expect(existsSync('public/icons/sparrow.svg')).toBe(true);
    vi.doUnmock('../contexts/SpeakEasyContext.tsx');
  });

  it('the iPhone app is called Sparrow under its icon and when it asks for the camera', () => {
    const plist = read('ios/App/App/Info.plist');
    expect(plist).toMatch(/CFBundleDisplayName<\/key>\s*<string>Sparrow<\/string>/);
    expect(plist).not.toContain('SpeakEasy');
    expect(read('android/app/src/main/res/values/strings.xml')).toContain('<string name="app_name">SpeakEasy AAC</string>');
  });
});

/*
 * These are not names people read. A device finds a family's boards and backups
 * by them, so changing one would make every board look lost.
 */
describe('the hidden names never change', () => {
  it('the board storage, the app ids and the backup mark', async () => {
    expect(read('services/storage.ts')).toContain("const DB_NAME = 'speakeasy_aac_db';");
    expect(read('capacitor.config.ts')).toContain("appId: 'com.azatkooman.speakeasy'");
    expect(read('android/app/build.gradle')).toContain('applicationId "com.azatkooman.speakeasy"');
    expect(read('ios/App/App.xcodeproj/project.pbxproj')).toContain('PRODUCT_BUNDLE_IDENTIFIER = com.azatkooman.speakeasy;');
    const { BACKUP_FORMAT } = await import('../services/backup');
    expect(BACKUP_FORMAT).toBe('speakeasy-aac-backup');
  });

  it('a backup made by SpeakEasy opens in Sparrow, and the other way round', async () => {
    const old = JSON.stringify({
      format: 'speakeasy-aac-backup', version: 1, exportedAt: 1,
      profile: { id: 'p', name: 'Ada', age: 6, colorTheme: 'blue', createdAt: 1 },
      boards: [{ id: 'b', profileId: 'p', label: 'Home', createdAt: 1 }], categories: [], items: [],
    });
    for (const p of ['ios', 'android']) {
      platform = p;
      vi.resetModules();
      const backup = await import('../services/backup');
      expect(backup.parseBackup(old).profile.name).toBe('Ada');
      const name = p === 'ios' ? 'Sparrow' : 'SpeakEasy';
      expect(() => backup.parseBackup('{}')).toThrow(`not a ${name} backup`);
      expect(backup.backupFilename('Ada', 0)).toMatch(new RegExp(`^${name.toLowerCase()}-Ada-`));
    }
  });
});
