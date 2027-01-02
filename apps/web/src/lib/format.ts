const toLocale = (language: string) => (language === 'de' ? 'de-DE' : 'en-GB');

export const formatDate = (date: Date, language: string) =>
  date.toLocaleDateString(toLocale(language), { dateStyle: 'medium' });

/** Formats a day such as "2027-01-31", which is the same in every time zone. */
export const formatDay = (day: string, language: string) =>
  new Date(day).toLocaleDateString(toLocale(language), {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });

export const formatTime = (date: Date, language: string) =>
  date.toLocaleString(toLocale(language), {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

/** 8550 becomes "85,50 €" or "€85.50". */
export const formatCents = (cents: number, language: string) =>
  (cents / 100).toLocaleString(toLocale(language), {
    style: 'currency',
    currency: 'EUR',
  });

/** 8550 becomes "85,50" or "85.50", to edit it in a field. */
export const centsToInput = (cents: number, language: string) =>
  (cents / 100).toFixed(2).replace('.', language === 'de' ? ',' : '.');

const readNumber = (input: string) => Number(input.trim().replace(',', '.'));

/** Reads "85,50" and "85.50" in both languages. */
export const inputToCents = (input: string) =>
  Math.round(readNumber(input) * 100);

/** 1500 becomes "1,5" or "1.5". */
export const thousandthsToInput = (thousandths: number, language: string) =>
  (thousandths / 1000).toString().replace('.', language === 'de' ? ',' : '.');

export const inputToThousandths = (input: string) =>
  Math.round(readNumber(input) * 1000);

/** The local day as "2027-01-31", which date fields need. */
export const toDateInput = (date: Date) => date.toLocaleDateString('sv-SE');
