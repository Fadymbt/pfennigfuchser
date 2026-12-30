import { expect, it } from 'vitest';
import { isValidIban } from './iban.ts';

it.each([
  ['DE89370400440532013000', true],
  ['GB82WEST12345698765432', true],
  ['DE89370400440532013001', false], // one wrong digit
  ['DE8937040044053201300', false], // too short
  ['hello', false],
])('checks the IBAN %s', (iban, expected) => {
  expect(isValidIban(iban)).toBe(expected);
});
