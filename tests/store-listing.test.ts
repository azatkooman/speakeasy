import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseListing } from '../store/listing/parse';

const DIR = join(process.cwd(), 'store', 'listing');
const read = (locale: string) => readFileSync(join(DIR, `${locale}.md`), 'utf8');

const SEARCH_TERM: Record<string, string> = {
  'en-US': 'AAC',
  'ru-RU': 'АДК',
  'fr-FR': 'CAA',
  'es-ES': 'CAA',
  'de-DE': 'Unterstützte Kommunikation',
};

// Whole words, any case, so German "besteht" or Spanish "mejorar" are not caught.
export const BANNED: RegExp[] = [/\u2014/, /100\s?%/, /\bbest\b/i, /#1\b/, /clinically/i, /free download/i];
const LOCAL_BEST: Record<string, RegExp> = {
  'ru-RU': /лучш/i,
  'fr-FR': /\bmeilleure?s?\b/i,
  'es-ES': /\bmejor(es)?\b/i,
  'de-DE': /(^|[^\p{L}])beste[nrs]?(?![\p{L}])/iu,
};

// The offline line must say that speech needs a voice installed on the phone.
const OFFLINE_WORDS: Record<string, { internet: RegExp; voice: RegExp }> = {
  'en-US': { internet: /internet/i, voice: /voice/i },
  'ru-RU': { internet: /интернет/i, voice: /голос/i },
  'fr-FR': { internet: /internet/i, voice: /voix/i },
  'es-ES': { internet: /internet/i, voice: /voz/i },
  'de-DE': { internet: /internet/i, voice: /stimme/i },
};

const firstSentence = (text: string) => text.trim().split(/(?<=[.!?])\s/)[0];

describe('banned words', () => {
  it('catches any case, whole words only', () => {
    expect('The Best app').toMatch(BANNED[2]);
    expect('Free Download now').toMatch(BANNED[5]);
    expect('bestimmt').not.toMatch(BANNED[2]);
    expect('Das besteht').not.toMatch(LOCAL_BEST['de-DE']);
    expect('Die beste App').toMatch(LOCAL_BEST['de-DE']);
  });
});

describe('parseListing', () => {
  it('counts characters, not bytes', () => {
    const short = 'Ж'.repeat(80);
    const { short: parsed } = parseListing(
      `# Name\nSpeakEasy AAC\n\n# Short description\n${short}\n\n# Full description\nТекст.\n`,
    );
    expect(parsed).toBe(short);
    expect([...parsed].length).toBeLessThanOrEqual(80);
  });
});

for (const locale of Object.keys(SEARCH_TERM)) {
  describe(`store listing ${locale}`, () => {
    const listing = parseListing(read(locale));
    const all = `${listing.name}\n${listing.short}\n${listing.full}`;

    it('has name, short and full', () => {
      expect(listing.name).toBe('SpeakEasy AAC');
      expect(listing.short.length).toBeGreaterThan(0);
      expect(listing.full.length).toBeGreaterThan(0);
    });

    it('fits Play limits', () => {
      expect([...listing.name].length).toBeLessThanOrEqual(30);
      expect([...listing.short].length).toBeLessThanOrEqual(80);
      expect([...listing.full].length).toBeLessThanOrEqual(4000);
    });

    it('has the search term', () => {
      expect(listing.short).toContain(SEARCH_TERM[locale]);
    });

    it('no banned words', () => {
      for (const re of BANNED) expect(all, String(re)).not.toMatch(re);
      const local = LOCAL_BEST[locale];
      if (local) expect(all, String(local)).not.toMatch(local);
    });

    it('no emoji in name or short', () => {
      expect(`${listing.name}${listing.short}`).not.toMatch(/\p{Extended_Pictographic}/u);
    });

    it('offline claim mentions the voice', () => {
      const { internet, voice } = OFFLINE_WORDS[locale];
      const line = listing.full.split('\n').find((l) => internet.test(l));
      expect(line, 'a line about internet').toBeTruthy();
      expect(line).toMatch(voice);
    });

    it('credits ARASAAC', () => {
      expect(listing.full).toContain('ARASAAC');
      expect(listing.full).toContain('CC BY-NC-SA');
    });

    if (locale !== 'en-US') {
      it('no English left in other locales', () => {
        const en = parseListing(read('en-US'));
        expect(listing.full).not.toContain(firstSentence(en.full));
      });
    }
  });
}
