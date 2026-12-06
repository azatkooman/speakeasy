// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useDocumentLang } from '../utils/useDocumentLang';

describe('useDocumentLang', () => {
  it('sets the page language and follows changes', () => {
    const { rerender } = renderHook(({ lang }) => useDocumentLang(lang), { initialProps: { lang: 'de' } });
    expect(document.documentElement.lang).toBe('de');
    rerender({ lang: 'ru' });
    expect(document.documentElement.lang).toBe('ru');
  });
});
