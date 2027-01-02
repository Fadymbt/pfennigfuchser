// Days are texts such as "2027-01-31", which sort correctly and have no time
// zone. The database stores them as dates.

export const toDay = (date: Date) => date.toISOString().slice(0, 10);

/** Today in Germany, no matter where the server is. */
export const today = (now = new Date()) =>
  now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });

export const addDays = (day: string, days: number) => {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() + days);
  return toDay(date);
};
