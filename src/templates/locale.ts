import type { Template } from '../document/schema';

/** The language of the text a template ships with; template names and descriptions stay English. */
export type TemplateLocale = 'sv' | 'en';

/** Swedish when any preferred language is Swedish, otherwise English. */
export function templateLocale(languages: readonly string[]): TemplateLocale {
  return languages.some((language) => /^sv(-|$)/i.test(language)) ? 'sv' : 'en';
}

/** The locale of this device, from the browser's language list. */
export function currentTemplateLocale(): TemplateLocale {
  if (typeof navigator === 'undefined') return 'en';
  const languages = navigator.languages.length > 0 ? navigator.languages : [navigator.language];
  return templateLocale(languages);
}

/** One of two texts (or numbers) by locale. */
export function pick<T>(locale: TemplateLocale, sv: T, en: T): T {
  return locale === 'sv' ? sv : en;
}

/** A template built for a locale: ids, layout, fonts and sizes never differ, only the texts. */
export type TemplateFactory = (locale: TemplateLocale) => Template;
