import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { getTranslation, type TranslationKey } from '../services/translations';
import type { AppLanguage } from '../types';

/**
 * The privacy and support pages the app stores link to. Plain files, so they
 * can be copied to any website as they are.
 */
const PUBLIC = join(process.cwd(), 'public');
const PAGES = ['privacy/index.html', 'privacy/ru/index.html', 'support/index.html', 'support/ru/index.html'];
const read = (p: string) => readFileSync(join(PUBLIC, p), 'utf8');

describe.each(PAGES)('%s', (path) => {
  const html = read(path);

  it('says which language it is in, and has a contact address', () => {
    expect(html).toContain(`<html lang="${path.includes('/ru/') ? 'ru' : 'en'}">`);
    expect(html).toContain('mailto:');
    expect(html).not.toMatch(/\u2014|\{[A-Z]+\}/);
  });

  it('every link to another page leads somewhere, wherever the folder is hosted', () => {
    const links = [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]).filter(h => !/^(https:|mailto:)/.test(h));
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link, 'relative').not.toMatch(/^\//);
      expect(existsSync(join(PUBLIC, dirname(path), link, 'index.html')), link).toBe(true);
    }
  });

  it('loads nothing from elsewhere', () => {
    expect(html).not.toMatch(/<script|<link|<img|@import/);
  });
});

describe('the privacy page tells the whole truth', () => {
  it.each(['privacy/index.html', 'privacy/ru/index.html'])('%s names the one thing sent online, and device backups', (p) => {
    const html = read(p);
    for (const word of ['ARASAAC', 'arasaac.org', 'iCloud', 'Google']) expect(html).toContain(word);
  });
});

describe('the support page uses the words on the buttons', () => {
  const KEYS: TranslationKey[] = [
    'learning.settings_row', 'modal.settings.test_voice', 'modal.settings.voice_language', 'modal.settings.export',
    'profile.restore', 'common.undo', 'move.title',
  ];
  it.each([['en', 'support/index.html'], ['ru', 'support/ru/index.html']] as [AppLanguage, string][])('%s', (lang, p) => {
    const html = read(p);
    for (const k of KEYS) expect(html, k).toContain(getTranslation(lang, k));
  });
});
