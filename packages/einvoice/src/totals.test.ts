import { describe, expect, it } from 'vitest';
import { calculateTotals, lineNetCents, type VatRate } from './totals.ts';

const line = (
  unitPriceCents: number,
  vatRate: VatRate = 'standard',
  quantityThousandths = 1000,
) => ({ unitPriceCents, vatRate, quantityThousandths });

describe('lineNetCents', () => {
  it.each([
    [1500, 8550, 12825], // 1.5 × 85.50 € = 128.25 €
    [333, 1000, 333], // 0.333 × 10.00 € = 3.33 €
    [500, 1, 1], // half a cent is rounded up
    [1000, 0, 0],
  ])('multiplies %i thousandths by %i cents', (quantity, price, net) => {
    expect(
      lineNetCents({ quantityThousandths: quantity, unitPriceCents: price }),
    ).toBe(net);
  });
});

describe('calculateTotals', () => {
  it('adds up each VAT rate on its own', () => {
    expect(
      calculateTotals(
        [line(10_000), line(5000, 'reduced'), line(2000), line(700, 'zero')],
        false,
      ),
    ).toEqual({
      netCents: 17_700,
      vat: [
        { rate: 'standard', netCents: 12_000, vatCents: 2280 },
        { rate: 'reduced', netCents: 5000, vatCents: 350 },
        { rate: 'zero', netCents: 700, vatCents: 0 },
      ],
      vatCents: 2630,
      grossCents: 20_330,
    });
  });

  it('rounds the VAT once per rate and not per line', () => {
    // Each line alone has 0.19 cents VAT, which would be rounded to 0.
    const lines = Array.from({ length: 10 }, () => line(1));

    expect(calculateTotals(lines, false).vatCents).toBe(2);
  });

  it('gives the exact opposite for a cancellation', () => {
    const lines = [line(5, 'standard', 500), line(50, 'reduced', 1000)];
    const negative = lines.map((line) => ({
      ...line,
      quantityThousandths: -line.quantityThousandths,
    }));

    const { netCents, vatCents, grossCents } = calculateTotals(lines, false);
    expect(calculateTotals(negative, false)).toMatchObject({
      netCents: -netCents,
      vatCents: -vatCents,
      grossCents: -grossCents,
    });
  });

  it('charges no VAT for a small business', () => {
    expect(calculateTotals([line(10_000)], true)).toEqual({
      netCents: 10_000,
      vat: [],
      vatCents: 0,
      grossCents: 10_000,
    });
  });
});
