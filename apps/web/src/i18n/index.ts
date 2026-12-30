import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { de } from './de';
import { en, type Texts } from './en';

export type Language = 'de' | 'en';

// Lets TypeScript check the key in every t('…').
declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: Texts };
  }
}

const STORAGE_KEY = 'language';

const firstLanguage = (): Language => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'de' || saved === 'en') return saved;

  return navigator.language.startsWith('de') ? 'de' : 'en';
};

// Screen readers use this attribute to choose the right pronunciation.
i18next.on('languageChanged', (language) => {
  document.documentElement.lang = language;
});

void i18next.use(initReactI18next).init({
  resources: { de: { translation: de }, en: { translation: en } },
  lng: firstLanguage(),
  interpolation: { escapeValue: false }, // React already escapes all texts
});

export const setLanguage = (language: Language) => {
  localStorage.setItem(STORAGE_KEY, language);
  void i18next.changeLanguage(language);
};
