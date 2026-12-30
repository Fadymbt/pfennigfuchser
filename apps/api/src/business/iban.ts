// An IBAN contains two check digits. Move the first four characters to the end,
// turn letters into numbers (A = 10), and the rest of a division by 97 is 1.
export const isValidIban = (iban: string): boolean => {
  if (!/^[A-Z]{2}\d{2}[A-Z\d]{11,30}$/.test(iban)) return false;
  if (iban.startsWith('DE') && iban.length !== 22) return false;

  const digits = (iban.slice(4) + iban.slice(0, 4)).replace(
    /[A-Z]/g,
    (letter) => parseInt(letter, 36).toString(),
  );

  return BigInt(digits) % 97n === 1n;
};
