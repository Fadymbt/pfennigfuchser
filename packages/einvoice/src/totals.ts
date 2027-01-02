// The API and the web app both use this file, so the totals on the screen and
// on the invoice cannot differ.

export const vatPercent = { standard: 19, reduced: 7, zero: 0 } as const;

export type VatRate = keyof typeof vatPercent;

/** All numbers are whole, because decimal numbers in JavaScript are not exact:
 * 1.5 hours are 1500 thousandths, and 85.50 euros are 8550 cents. */
export type InvoiceLine = {
  quantityThousandths: number;
  unitPriceCents: number;
  vatRate: VatRate;
};

export type Totals = {
  netCents: number;
  vat: { rate: VatRate; netCents: number; vatCents: number }[];
  vatCents: number;
  grossCents: number;
};

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

// Rounds 0.5 away from zero. Math.round(-1.5) is -1, so a cancellation could
// differ from its invoice by one cent.
const round = (value: number) => Math.sign(value) * Math.round(Math.abs(value));

export const lineNetCents = ({
  quantityThousandths,
  unitPriceCents,
}: Omit<InvoiceLine, 'vatRate'>) =>
  round((quantityThousandths * unitPriceCents) / 1000);

/**
 * VAT is rounded once per rate and not per line, as the e-invoice standard
 * EN 16931 expects. Small businesses (§ 19 UStG) charge no VAT at all.
 */
export const calculateTotals = (
  lines: InvoiceLine[],
  isSmallBusiness: boolean,
): Totals => {
  const rates = Object.keys(vatPercent) as VatRate[];
  const vat = isSmallBusiness
    ? []
    : rates
        .filter((rate) => lines.some(({ vatRate }) => vatRate === rate))
        .map((rate) => {
          const netCents = sum(
            lines.filter(({ vatRate }) => vatRate === rate).map(lineNetCents),
          );
          const vatCents = round((netCents * vatPercent[rate]) / 100);
          return { rate, netCents, vatCents };
        });

  const netCents = sum(lines.map(lineNetCents));
  const vatCents = sum(vat.map(({ vatCents }) => vatCents));

  return { netCents, vat, vatCents, grossCents: netCents + vatCents };
};
