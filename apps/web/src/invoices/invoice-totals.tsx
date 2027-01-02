import type { Totals } from '@pfennigfuchser/einvoice';
import { useTranslation } from 'react-i18next';
import { Amounts } from '@/components/amounts';
import { Panel } from '@/components/panel';
import { formatCents } from '@/lib/format';

type InvoiceTotalsProps = { totals: Totals; isSmallBusiness: boolean };

export const InvoiceTotals = ({
  totals: { netCents, vat, grossCents },
  isSmallBusiness,
}: InvoiceTotalsProps) => {
  const { t, i18n } = useTranslation();
  const format = (cents: number) => formatCents(cents, i18n.language);

  return (
    <Panel
      title={t('invoices.totals')}
      {...(isSmallBusiness && { text: t('products.noVat') })}
    >
      <Amounts
        rows={[
          { label: t('invoices.net'), value: format(netCents) },
          ...vat.map(({ rate, netCents, vatCents }) => ({
            label: t('invoices.vat', {
              rate: t(`products.vatRates.${rate}`),
              net: format(netCents),
            }),
            value: format(vatCents),
          })),
        ]}
        total={{ label: t('invoices.gross'), value: format(grossCents) }}
      />
    </Panel>
  );
};
