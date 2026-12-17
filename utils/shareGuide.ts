import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import type { AppLanguage } from '../types';
import { guideUrl } from './guideHtml';

/**
 * Hand the guide's link to whoever the parent picks: a specialist, a grandparent,
 * a teacher. A link rather than a file, so it is always the current version.
 * A cancelled share is not an error.
 */
export const shareGuide = async (lang: AppLanguage): Promise<void> => {
  const url = guideUrl(lang);
  try {
    if (Capacitor.isNativePlatform()) {
      await Share.share({ url, dialogTitle: url });
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ url });
      return;
    }
  } catch {
    return;
  }
  window.open(url, '_blank', 'noopener');
};
