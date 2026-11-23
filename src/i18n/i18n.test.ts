import { afterEach, describe, expect, it } from 'vitest';
import i18n, { DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY, changeLanguage } from './index.ts';

describe('i18n foundation', () => {
  afterEach(() => changeLanguage('ar'));

  it('العربية هي الافتراضية مع rtl', () => {
    expect(DEFAULT_LANGUAGE).toBe('ar');
    expect(i18n.language).toBe('ar');
    expect(i18n.t('common.appName')).toBe('ريملينك');
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('التبديل للإنجليزية يغيّر النص و lang و dir ويحفظ الاختيار', async () => {
    await changeLanguage('en');
    expect(i18n.t('common.appName')).toBe('REEMLINK');
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
  });

  it('الرجوع للعربية يعيد rtl', async () => {
    await changeLanguage('en');
    await changeLanguage('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar');
  });
});
