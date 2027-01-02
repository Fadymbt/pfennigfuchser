import { lineNetCents } from '@pfennigfuchser/einvoice';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Details } from '@/components/details';
import { Panel, Row } from '@/components/panel';
import { formatCents, formatDay, thousandthsToInput } from '@/lib/format';
import { InvoiceTotals } from './invoice-totals';
import type { Invoice } from './invoices';

/** An invoice that can only be read. */
export const InvoiceView = ({ invoice }: { invoice: Invoice }) => {
  const {
    t,
    i18n: { language },
  } = useTranslation();
  const { buyer, seller, serviceStart, serviceEnd, issueDate, dueDate } =
    invoice;
  const day = (value: string | null) => value && formatDay(value, language);

  return (
    <>
      <Panel title={t('invoices.basics')}>
        <Details
          rows={[
            {
              label: t('invoices.client'),
              value: `${buyer.name}\n${buyer.street}\n${buyer.postalCode} ${buyer.city}`,
            },
            { label: t('invoices.department'), value: invoice.department.name },
            {
              label: t('invoices.serviceStart'),
              value: [serviceStart, serviceEnd]
                .filter((date) => date !== null)
                .map(day)
                .join(' – '),
            },
            { label: t('invoices.issueDate'), value: day(issueDate) },
            { label: t('invoices.dueDate'), value: day(dueDate) },
            {
              label: t('business.paymentTermDays'),
              // After sending, the due date says it.
              value: !issueDate && invoice.paymentTermDays.toString(),
            },
            ...(['cancels', 'cancelledBy'] as const).map((relation) => {
              const other = invoice[relation];
              return {
                label: t(`invoices.${relation}`),
                value: other && (
                  <Link to={`../invoices/${other.id}`}>{other.number}</Link>
                ),
              };
            }),
          ]}
        />
      </Panel>

      <Panel title={t('invoices.items')}>
        {invoice.lines.map((line, index) => (
          <Row
            key={index}
            title={line.description}
            text={[
              t('invoices.quantityAndPrice', {
                quantity: thousandthsToInput(
                  line.quantityThousandths,
                  language,
                ),
                unit: t(`products.units.${line.unit}`),
                price: formatCents(line.unitPriceCents, language),
              }),
              ...(seller.isSmallBusiness
                ? []
                : [t(`products.vatRates.${line.vatRate}`)]),
            ].join(' · ')}
            actions={formatCents(lineNetCents(line), language)}
          />
        ))}
      </Panel>

      <InvoiceTotals
        totals={invoice}
        isSmallBusiness={seller.isSmallBusiness}
      />
      {invoice.note && <Panel title={t('invoices.note')} text={invoice.note} />}
    </>
  );
};
