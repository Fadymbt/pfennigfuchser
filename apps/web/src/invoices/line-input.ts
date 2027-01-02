import type { Product } from '@/catalog/products';
import {
  centsToInput,
  inputToCents,
  inputToThousandths,
  thousandthsToInput,
} from '@/lib/format';
import type { Line } from './invoices';

/** One line of the form, with the numbers exactly as the user types them. */
export type LineInput = {
  key: string;
  description: string;
  quantity: string;
  unit: Line['unit'];
  unitPrice: string;
  vatRate: Line['vatRate'];
};

export const quantityPattern = '(?=.*[1-9])\\s*\\d{1,5}([.,]\\d{1,3})?\\s*';
export const pricePattern = '\\s*\\d{1,7}([.,]\\d{1,2})?\\s*';

export const emptyLine = (): LineInput => ({
  key: crypto.randomUUID(),
  description: '',
  quantity: '1',
  unit: 'hour',
  unitPrice: '',
  vatRate: 'standard',
});

export const fromProduct = (
  { name, unit, unitPriceCents, vatRate }: Product,
  language: string,
): LineInput => ({
  key: crypto.randomUUID(),
  description: name,
  quantity: '1',
  unit,
  unitPrice: centsToInput(unitPriceCents, language),
  vatRate,
});

export const fromLine = (line: Line, language: string): LineInput => ({
  ...fromProduct({ ...line, name: line.description }, language),
  quantity: thousandthsToInput(line.quantityThousandths, language),
});

const matches = (pattern: string, input: string) =>
  new RegExp(`^(?:${pattern})$`).test(input);

/** A number that is not complete yet counts as 0 in the totals. */
export const toLine = ({
  description,
  quantity,
  unit,
  unitPrice,
  vatRate,
}: LineInput): Line => ({
  description,
  quantityThousandths: matches(quantityPattern, quantity)
    ? inputToThousandths(quantity)
    : 0,
  unit,
  unitPriceCents: matches(pricePattern, unitPrice)
    ? inputToCents(unitPrice)
    : 0,
  vatRate,
});
