import { calculateTotals } from '@pfennigfuchser/einvoice';
import { useTranslation } from 'react-i18next';
import { useCurrentBusiness } from '@/business/business';
import { Amounts } from '@/components/amounts';
import { Panel } from '@/components/panel';
import { formatCents } from '@/lib/format';
import type { Line } from './invoices';

export const InvoiceTotals = ({ lines }: { lines: Line[] }) => {
  const { t, i18n } = useTranslation();
  const { isSmallBusiness } = useCurrentBusiness();
  const { netCents, vat, grossCents } = calculateTotals(lines, isSmallBusiness);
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
