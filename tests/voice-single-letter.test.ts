import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

/**
 * Apple's voices read a capital letter that stands alone by its name: the card
 * "I" came out as "capital I", on iPhone, iPad and Mac. Measured with
 * AVSpeechSynthesizer: "I" lasts as long as "capital I", "i" as long as "eye".
 * Russian, French, Spanish and German voices do the same.
 */
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false, getPlatform: () => 'ios', convertFileSrc: (p: string) => p },
}));
vi.mock('@capgo/capacitor-speech-synthesis', () => ({ SpeechSynthesis: { speak: vi.fn(), cancel: vi.fn() } }));

class Utterance {
  onend: (() => void) | null = null;
  constructor(public text: string) {}
}
const said: string[] = [];

describe('a card with one letter', () => {
  beforeEach(() => {
    vi.resetModules();
    said.length = 0;
    const speechSynthesis = {
      getVoices: () => [{ name: 'Samantha', lang: 'en-US' }], cancel: () => {}, paused: false,
      speak: (u: Utterance) => { said.push(u.text); u.onend?.(); },
    };
    vi.stubGlobal('window', { speechSynthesis, setTimeout, addEventListener: () => {} });
    vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it.each([
    ['I', 'en', 'i'], [' I ', 'en', 'i'], ['Я', 'ru', 'я'], ['À', 'fr', 'à'], ['B', 'en', 'b'],
  ] as const)('%s is said as a word, not as "capital"', async (text, language, expected) => {
    const { voiceService } = await import('../services/voice');
    await voiceService.speak({ text, language });
    expect(said).toEqual([expected]);
  });

  it.each(['I want', 'TV', 'Anna', '5'])('%s is left as it is', async (text) => {
    const { voiceService } = await import('../services/voice');
    await voiceService.speak({ text, language: 'en' });
    expect(said).toEqual([text]);
  });
});
