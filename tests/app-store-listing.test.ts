import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseAppStoreListing } from '../store/listing/parse';
import { DEVICES, pictureName } from '../store/screenshots/devices.mjs';

const read = (locale: string) =>
  parseAppStoreListing(readFileSync(join(process.cwd(), 'store', 'app-store', `${locale}.md`), 'utf8'));
const LOCALES = ['en-US', 'ru-RU', 'fr-FR', 'es-ES', 'de-DE'];
const LIMITS = { Name: 30, Subtitle: 30, 'Promotional text': 170, Keywords: 100, Description: 4000 } as const;

/** Words for "phone": on an iPad they are wrong, and "iPhone" is written out where it is meant. */
const PHONE: Record<string, RegExp> = {
  'en-US': /\bphones?\b/i, 'ru-RU': /телефон/i, 'fr-FR': /téléphone/i, 'es-ES': /\bmóvil/i, 'de-DE': /\bHandy/i,
};
/** An offline claim must say that speech needs a voice on the device. */
const OFFLINE: Record<string, [RegExp, RegExp]> = {
  'en-US': [/internet/i, /voice/i], 'ru-RU': [/интернет/i, /голос/i], 'fr-FR': [/internet/i, /voix/i],
  'es-ES': [/internet/i, /voz/i], 'de-DE': [/internet/i, /stimme/i],
};

describe.each(LOCALES)('App Store text %s', (locale) => {
  const text = read(locale);
  const all = Object.values(text).join('\n');

  it('fills every field within Apple’s limits', () => {
    for (const [field, max] of Object.entries(LIMITS) as [keyof typeof LIMITS, number][]) {
      expect([...text[field]].length, field).toBeGreaterThan(0);
      expect([...text[field]].length, field).toBeLessThanOrEqual(max);
    }
  });

  it('uses the new name, and only that', () => {
    expect(text.Name).toBe('Sparrow AAC');
    expect(text.Description).toContain('Sparrow AAC');
    expect(all).not.toMatch(/speakeasy/i);
  });

  it('does not name other stores or systems, which Apple rejects', () => {
    expect(all).not.toMatch(/android|google|play store/i);
    expect(all).not.toMatch(PHONE[locale]);
  });

  it('has no price words, em dashes or trademarks', () => {
    expect(`${text.Name}${text.Subtitle}`).not.toMatch(/free|бесплат|gratuit|gratis|kostenlos/i);
    expect(all).not.toMatch(/\u2014|\bPECS\b|proloquo/i);
  });

  it('keywords are not wasted on spaces, repeats or words Apple already reads', () => {
    const words = text.Keywords.split(',');
    expect(text.Keywords).not.toMatch(/,\s|\s,/);
    expect(new Set(words.map((w) => w.toLowerCase())).size).toBe(words.length);
    expect(words.map((w) => w.toLowerCase())).not.toContain('aac');
  });

  it('every line about internet mentions the voice', () => {
    const [internet, voice] = OFFLINE[locale];
    const lines = all.split('\n').filter((l) => internet.test(l));
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) expect(line).toMatch(voice);
  });

  it('credits ARASAAC', () => {
    expect(text.Description).toContain('ARASAAC');
    expect(text.Description).toContain('CC BY-NC-SA');
  });
});

describe('App Store pictures', () => {
  it('show the app as it is on an iPhone, and the Google Play ones as it is on Android', () => {
    expect([DEVICES.iphone.platform, DEVICES.ipad.platform]).toEqual(['ios', 'ios']);
    expect([DEVICES.phone.platform, DEVICES.tablet.platform]).toEqual(['android', 'android']);
  });

  it('have the sizes and count Apple takes, in order', () => {
    expect(DEVICES.iphone.picture).toEqual({ width: 1320, height: 2868 });
    expect(DEVICES.ipad.picture).toEqual({ width: 2752, height: 2064 });
    for (const d of ['iphone', 'ipad'] as const) {
      expect(DEVICES[d].shots.length).toBeLessThanOrEqual(10);
      const names = DEVICES[d].shots.map((s: string) => pictureName(d, s));
      expect([...names].sort()).toEqual(names);
    }
    // Play takes at most 8.
    expect(DEVICES.phone.shots.length).toBeLessThanOrEqual(8);
    expect(existsSync(join(process.cwd(), 'store', 'screenshots', 'frame.html'))).toBe(true);
  });
});
