import { describe, it, expect } from 'vitest';
import { getTranslation } from '../services/translations';
import { GUIDE_LANGS, SAME_APP, renderGuideHtml, escapeHtml } from '../utils/guideHtml';
import { guideUrl } from '../utils/siteUrls';
import { STEPS, stepKey, HELP_TOPICS, helpKey } from '../utils/learningContent';

describe('the printable web guide', () => {
  it.each(GUIDE_LANGS)('%s has all 6 steps, the help pages and the credit', (lang) => {
    const html = renderGuideHtml(lang);
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html).toContain(`lang="${lang}"`);
    for (const s of STEPS) {
      expect(html).toContain(escapeHtml(getTranslation(lang, stepKey(s, 'name'))));
      expect(html).toContain(escapeHtml(getTranslation(lang, stepKey(s, 'do'))));
    }
    for (const h of HELP_TOPICS) expect(html).toContain(escapeHtml(getTranslation(lang, helpKey(h, 'title'))));
    expect(html).toContain(escapeHtml(getTranslation(lang, 'guide.footer_credit')));
    expect(html).toContain(escapeHtml(getTranslation(lang, 'guide.footer_disclaimer', 'Sparrow AAC')));
    expect(html).not.toMatch(/\{name\}|\{n\}/);
    expect(html).not.toMatch(/PECS/i);
  });

  it.each(GUIDE_LANGS)('%s has the new name, and says that SpeakEasy AAC is the same app', (lang) => {
    const html = renderGuideHtml(lang);
    expect(html).toContain('| Sparrow AAC</title>');
    expect(html).toContain(escapeHtml(SAME_APP[lang]));
    expect(html.replace(escapeHtml(SAME_APP[lang]), '')).not.toContain('SpeakEasy');
  });

  it('escapes text so quotes and angle brackets cannot break the page', () => {
    expect(escapeHtml(`a "b" <c> & 'd'`)).toBe('a &quot;b&quot; &lt;c&gt; &amp; &#39;d&#39;');
  });

  it('prints each step as its own block', () => {
    expect(renderGuideHtml('en')).toMatch(/@media print[\s\S]*break-inside:\s*avoid/);
  });

  it('links are built from the one base URL', () => {
    expect(guideUrl('ru')).toBe('https://speakeasy-phi-nine.vercel.app/guide/ru/');
    expect(GUIDE_LANGS).toEqual(['en', 'ru', 'fr', 'es', 'de']);
  });
});
