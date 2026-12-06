import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join(process.cwd(), 'store', 'screenshots');
const feature: Record<string, { tagline: string; sub: string }> = JSON.parse(readFileSync(join(DIR, 'feature.json'), 'utf8'));
const html = readFileSync(join(DIR, 'feature.html'), 'utf8');
const LOCALES = ['en-US', 'ru-RU', 'fr-FR', 'es-ES', 'de-DE'];

describe('feature graphic', () => {
  it('every locale has a tagline and a sub line', () => {
    expect(Object.keys(feature).sort()).toEqual([...LOCALES].sort());
    for (const l of LOCALES) {
      expect(feature[l].tagline.length, l).toBeGreaterThan(0);
      expect([...feature[l].tagline].length, l).toBeLessThanOrEqual(32);
      expect([...feature[l].sub].length, l).toBeLessThanOrEqual(45);
      expect(`${feature[l].tagline}${feature[l].sub}`, l).not.toMatch(/—|offline|hors ligne|sin conexión|офлайн/i);
    }
  });

  it('uses the approved English copy', () => {
    expect(feature['en-US']).toEqual({ tagline: 'Picture cards that speak', sub: 'Free · No ads · 5 languages' });
  });

  it('credits ARASAAC', () => {
    expect(html).toContain('ARASAAC');
    expect(html).toContain('CC BY-NC-SA');
  });
});
