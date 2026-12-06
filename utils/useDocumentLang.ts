import { useEffect } from 'react';

/**
 * Keeps <html lang> in step with the app language. Screen readers use it to
 * pick a voice, and the browser uses it to hyphenate long words correctly
 * (the side column relies on that on phones).
 */
export const useDocumentLang = (lang: string): void => {
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
};
