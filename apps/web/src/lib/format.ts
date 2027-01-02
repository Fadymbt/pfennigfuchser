const toLocale = (language: string) => (language === 'de' ? 'de-DE' : 'en-GB');

export const formatDate = (date: Date, language: string) =>
  date.toLocaleDateString(toLocale(language), { dateStyle: 'medium' });

/** 8550 becomes "85,50 €" or "€85.50". */
export const formatCents = (cents: number, language: string) =>
  (cents / 100).toLocaleString(toLocale(language), {
    style: 'currency',
    currency: 'EUR',
  });

/** 8550 becomes "85,50" or "85.50", to edit it in a field. */
export const centsToInput = (cents: number, language: string) =>
  (cents / 100).toFixed(2).replace('.', language === 'de' ? ',' : '.');

/** Reads "85,50" and "85.50" in both languages. */
export const inputToCents = (input: string) =>
  Math.round(Number(input.trim().replace(',', '.')) * 100);
