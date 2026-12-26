import type { AppLanguage } from '../types';

/**
 * The one place the site address lives.
 *
 * The same site also answers at speakeasy-phi-nine.vercel.app. Keep that one:
 * a browser stores boards separately for each address, so the boards of a
 * family who used it there are only there, and older apps link to it.
 */
export const SITE_URL = 'https://sparrow.azatkooman.org';

export const guideUrl = (lang: AppLanguage): string => `${SITE_URL}/guide/${lang}/`;

/** Written in English and Russian; the other languages open the English page. */
export const privacyUrl = (lang: AppLanguage): string => `${SITE_URL}/privacy/${lang === 'ru' ? 'ru/' : ''}`;
