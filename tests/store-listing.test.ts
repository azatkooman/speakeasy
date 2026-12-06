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

const BANNED = ['—', '100%', 'best', '#1', 'clinically', 'free download'];
const LOCAL_BEST: Record<string, string> = {
  'ru-RU': 'лучш',
  'fr-FR': 'meilleur',
  'es-ES': 'mejor',
  'de-DE': 'beste',
};

const firstSentence = (text: string) => text.trim().split(/(?<=[.!?])\s/)[0];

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
