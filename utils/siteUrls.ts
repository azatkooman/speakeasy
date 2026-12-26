import type { AppLanguage } from '../types';

/** The one place the site address lives; a new domain is a one-line change. */
export const SITE_URL = 'https://speakeasy-phi-nine.vercel.app';

export const guideUrl = (lang: AppLanguage): string => `${SITE_URL}/guide/${lang}/`;

/** Written in English and Russian; the other languages open the English page. */
export const privacyUrl = (lang: AppLanguage): string => `${SITE_URL}/privacy/${lang === 'ru' ? 'ru/' : ''}`;
