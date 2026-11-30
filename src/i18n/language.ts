export type Language = 'en' | 'ko';
export const LANGUAGE_STORAGE_KEY = 'emil-portfolio-language';

export function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'ko';
}

export function resolveLanguage(options: {
  urlLanguage?: unknown;
  storedLanguage?: unknown;
  country?: string | null;
  browserLanguage?: string;
}): Language {
  if (isLanguage(options.urlLanguage)) return options.urlLanguage;
  if (isLanguage(options.storedLanguage)) return options.storedLanguage;
  if (options.country && /^[A-Z]{2}$/.test(options.country)) {
    return options.country === 'KR' ? 'ko' : 'en';
  }
  return options.browserLanguage?.toLowerCase().startsWith('ko') ? 'ko' : 'en';
}
