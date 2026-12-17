import { describe, it, expect } from 'vitest';
import type { AppLanguage } from '../types';
import { getTranslation } from '../services/translations';
import { LEARNING_KEYS, stepKey, introKey, helpKey, STEPS, HELP_TOPICS } from '../utils/learningContent';

const LANGS: AppLanguage[] = ['en', 'ru', 'fr', 'es', 'de'];

describe('learning steps copy', () => {
  it('every learning string exists in every language', () => {
    for (const lang of LANGS) for (const key of LEARNING_KEYS)
      expect(getTranslation(lang, key).trim(), `${lang} ${key}`).not.toBe('');
  });

  it('has no em dash and never says PECS', () => {
    for (const lang of LANGS) for (const key of LEARNING_KEYS) {
      const s = getTranslation(lang, key);
      expect(s, `${lang} ${key}`).not.toContain('—');
      expect(s, `${lang} ${key}`).not.toMatch(/PECS/i);
    }
  });

  it('keeps every placeholder the English text has', () => {
    for (const key of LEARNING_KEYS) {
      const holders = getTranslation('en', key).match(/\{\w+\}/g) ?? [];
      for (const lang of LANGS) for (const h of holders)
        expect(getTranslation(lang, key), `${lang} ${key}`).toContain(h);
    }
  });

  it('is really translated, not English left in place', () => {
    for (const lang of LANGS.filter(l => l !== 'en'))
      for (const s of STEPS)
        expect(getTranslation(lang, stepKey(s, 'do')), `${lang} step ${s}`).not.toBe(getTranslation('en', stepKey(s, 'do')));
  });

  it('check questions read right for a girl or a boy', () => {
    for (const s of STEPS) {
      expect(getTranslation('ru', stepKey(s, 'check')), `ru ${s}`).not.toMatch(/(^|\s)сам(\s|,|\?)/);
      expect(getTranslation('fr', stepKey(s, 'check')), `fr ${s}`).not.toMatch(/-t-il|\bseul\b|\blui-même\b/);
      expect(getTranslation('es', stepKey(s, 'check')), `es ${s}`).not.toMatch(/\bsolo\b/);
    }
    expect(getTranslation('ru', 'learning.intro3.body')).not.toContain('Речь это');
  });

  it('covers all 6 steps, 5 intro pages and 5 help topics', () => {
    expect(STEPS).toEqual([1, 2, 3, 4, 5, 6]);
    expect(HELP_TOPICS).toEqual(['help', 'break', 'no', 'wait', 'backup']);
    expect(LEARNING_KEYS).toContain(stepKey(6, 'check'));
    expect(LEARNING_KEYS).toContain(introKey(5, 'body'));
    expect(LEARNING_KEYS).toContain(helpKey('backup', 'title'));
    expect(LEARNING_KEYS).toContain('modal.settings.speak_on_tap');
    expect(LEARNING_KEYS).toContain('guide.child');
  });
});
