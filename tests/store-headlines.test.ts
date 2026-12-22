import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join(process.cwd(), 'store', 'screenshots');
const headlines: Record<string, Record<string, string>> = JSON.parse(
  readFileSync(join(DIR, 'headlines.json'), 'utf8'),
);
const frame = readFileSync(join(DIR, 'frame.html'), 'utf8');

const LOCALES = ['en-US', 'ru-RU', 'fr-FR', 'es-ES', 'de-DE'];
const SHOTS = ['01-board', '02-sentence', '03-rail', '04-own-photo', '05-own-voice', '06-drag', '07-languages', '08-keyboard', '09-learning'];

describe('store headlines', () => {
  it('every locale has all nine', () => {
    expect(Object.keys(headlines).sort()).toEqual([...LOCALES].sort());
    for (const locale of LOCALES) expect(Object.keys(headlines[locale]).sort(), locale).toEqual([...SHOTS].sort());
  });

  it('headline fits', () => {
    for (const locale of LOCALES) {
      for (const shot of SHOTS) {
        const text = headlines[locale][shot];
        expect([...text].length, `${locale} ${shot}`).toBeLessThanOrEqual(40);
        expect(text, `${locale} ${shot}`).not.toMatch(/—/);
      }
    }
  });

  it('English set', () => {
    expect(SHOTS.map((s) => headlines['en-US'][s])).toEqual([
      'Tap a picture, hear the word',
      'Build whole sentences',
      'Key words always in reach',
      'Add your own photos',
      'Record your own voice',
      'Arrange the board your way',
      'Speaks 5 languages',
      'Type a word, see its picture',
      'A step-by-step guide for parents',
    ]);
  });

  it('no English left in other locales', () => {
    for (const locale of LOCALES.filter((l) => l !== 'en-US')) {
      for (const shot of SHOTS) expect(headlines[locale][shot], `${locale} ${shot}`).not.toBe(headlines['en-US'][shot]);
    }
  });

  it('credit flag', () => {
    expect(frame).toContain('ARASAAC');
    expect(frame).toContain('CC BY-NC-SA');
  });
});

describe('tablet frame', () => {
  it('frame.html has a 1920 x 1080 tablet layout', () => {
    expect(frame).toMatch(/\.tablet[^{]*\{[^}]*width:\s*1920px/);
    expect(frame).toMatch(/\.tablet[^{]*\{[^}]*height:\s*1080px/);
  });
});
