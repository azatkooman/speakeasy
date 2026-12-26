import type { AppLanguage } from '../types';
import { getTranslation, type TranslationKey } from '../services/translations';
import { SITE_URL } from './siteUrls';
import { STEPS, stepKey, introKey, HELP_TOPICS, helpKey } from './learningContent';

/**
 * The printable guide for specialists and parents, as plain static pages.
 *
 * Built at build time from the same translation strings as the app (see the
 * guidePages plugin in vite.config.ts), so the web guide and the screens in the
 * app can never say different things. One page per language at
 * /guide/<lang>/. "Save as PDF" is the browser's own print dialog.
 */

/** The web pages already use the new name, on every device. See utils/appName.ts for the app itself. */
const NAME = 'Sparrow AAC';

/** Goes away once Android and the web have the new name too. */
export const SAME_APP: Record<AppLanguage, string> = {
  en: 'Sparrow AAC and SpeakEasy AAC are the same app. On Android and on the web it still has its old name, SpeakEasy AAC.',
  ru: 'Sparrow AAC и SpeakEasy AAC: это одно и то же приложение. На Android и в браузере оно пока носит прежнее имя, SpeakEasy AAC.',
  fr: 'Sparrow AAC et SpeakEasy AAC sont la même application. Sur Android et sur le web, elle porte encore son ancien nom, SpeakEasy AAC.',
  es: 'Sparrow AAC y SpeakEasy AAC son la misma aplicación. En Android y en la web todavía lleva su nombre anterior, SpeakEasy AAC.',
  de: 'Sparrow AAC und SpeakEasy AAC sind dieselbe App. Auf Android und im Web heißt sie noch SpeakEasy AAC.',
};

export const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.azatkooman.speakeasy';
export const GUIDE_LANGS: AppLanguage[] = ['en', 'ru', 'fr', 'es', 'de'];

export const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const STYLE = `
  :root { color-scheme: light; }
  body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #1e293b; max-width: 46rem; margin: 0 auto; padding: 1.5rem; line-height: 1.5; }
  h1 { font-size: 1.8rem; margin: 0 0 .5rem; }
  h2 { font-size: 1.3rem; margin: 2rem 0 .75rem; }
  .intro { color: #475569; }
  .card { border: 2px solid #e2e8f0; border-radius: 1rem; padding: 1rem 1.25rem; margin: 0 0 1rem; break-inside: avoid; }
  .card h3 { margin: 0 0 .25rem; font-size: 1.15rem; }
  .num { display: inline-block; width: 1.8rem; height: 1.8rem; border-radius: 50%; background: #4f46e5; color: #fff; text-align: center; line-height: 1.8rem; font-weight: 800; margin-right: .5rem; }
  .goal { color: #475569; margin: .25rem 0 .75rem; }
  dl { margin: 0; } dt { font-weight: 700; margin-top: .5rem; } dd { margin: 0; }
  .do dt { color: #166534; } .dont dt { color: #991b1b; } .move dt { color: #075985; }
  footer { margin-top: 2.5rem; padding-top: 1rem; border-top: 1px solid #e2e8f0; color: #64748b; font-size: .9rem; }
  a { color: #4f46e5; }
  @media print {
    body { padding: 0; font-size: 11pt; }
    .card { break-inside: avoid; page-break-inside: avoid; }
    a { color: inherit; text-decoration: none; }
  }
`;

export const renderGuideHtml = (lang: AppLanguage): string => {
  const raw = (k: TranslationKey) =>
    getTranslation(lang, k, NAME).replace(/\{name\}/g, getTranslation(lang, 'guide.child'));
  const tx = (k: TranslationKey) => escapeHtml(raw(k));

  const intro = ([1, 2, 3] as const).map(n => `
    <section class="card"><h3>${tx(introKey(n, 'title'))}</h3><p>${tx(introKey(n, 'body'))}</p></section>`).join('');

  const steps = STEPS.map(s => `
    <section class="card">
      <h3><span class="num">${s}</span>${tx(stepKey(s, 'name'))}</h3>
      <p class="goal">${tx(stepKey(s, 'goal'))}</p>
      <dl>
        <div class="do"><dt>${tx('learning.do_label')}</dt><dd>${tx(stepKey(s, 'do'))}</dd></div>
        <div class="dont"><dt>${tx('learning.dont_label')}</dt><dd>${tx(stepKey(s, 'dont'))}</dd></div>
        <div class="move"><dt>${tx('learning.move_on_label')}</dt><dd>${tx(stepKey(s, 'move_on'))}</dd></div>
      </dl>
    </section>`).join('');

  const help = HELP_TOPICS.map(h => `
    <section class="card"><h3>${tx(helpKey(h, 'title'))}</h3><p>${tx(helpKey(h, 'body'))}</p></section>`).join('');

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${tx('guide.title')} | ${NAME}</title>
<meta name="description" content="${tx('guide.intro')}">
<style>${STYLE}</style>
</head>
<body>
<header>
  <h1>${tx('guide.title')}</h1>
  <p class="intro">${tx('guide.intro')}</p>
</header>
<main>
  ${intro}
  <h2>${tx('learning.map_title')}</h2>
  ${steps}
  <h2>${tx('learning.more_help')}</h2>
  ${help}
</main>
<footer>
  <p>${tx('guide.get_app')} <a href="${PLAY_URL}">Google Play</a> · <a href="${SITE_URL}/">${escapeHtml(SITE_URL.replace('https://', ''))}</a></p>
  <p>${escapeHtml(SAME_APP[lang])}</p>
  <p>${tx('guide.footer_credit')}</p>
  <p>${tx('guide.footer_disclaimer')}</p>
</footer>
</body>
</html>
`;
};
