import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { canApprove, canWrite, useCurrentBusiness } from '@/business/business';
import { Page, PageMessage } from '@/components/page';
import { ApiError } from '@/lib/api';
import { NotFoundPage } from '@/not-found-page';
import { DraftEditor } from './draft-editor';
import { InvoiceHistory } from './invoice-history';
import { InvoiceView } from './invoice-view';
import { useInvoice } from './invoices';
import { ReturnForm } from './return-form';
import { SendPanel } from './send-panel';
import { SentPanel } from './sent-panel';
import { StatusBadge } from './status-badge';

export const InvoicePage = () => {
  const { t } = useTranslation();
  const { invoiceId = '' } = useParams();
  const business = useCurrentBusiness();
  const { data: invoice, error } = useInvoice(business.id, invoiceId);

  if (!invoice) {
    if (!error) return <PageMessage>{t('common.loading')}</PageMessage>;
    return error instanceof ApiError && [400, 404].includes(error.status) ? (
      <NotFoundPage />
    ) : (
      <PageMessage role="alert">{t('common.serverDown')}</PageMessage>
    );
  }
  const { id, type, status, number, client, events } = invoice;
  const mayWrite = canWrite(business);
  const isSent = type === 'invoice' && ['sent', 'paid'].includes(status);

  return (
    <Page
      key={id}
      title={
        number
          ? t(`invoices.types.${type}`, { number })
          : t('invoices.draftFor', { client: client.name })
      }
      badge={<StatusBadge invoice={invoice} />}
    >
      {mayWrite && status === 'draft' ? (
        <DraftEditor invoice={invoice} />
      ) : (
        <InvoiceView invoice={invoice} />
      )}
      {mayWrite && status === 'pending' && (
        <>
          <SendPanel invoice={invoice} version={invoice.version} />
          <ReturnForm id={id} />
        </>
      )}
      {canApprove(business) && isSent && <SentPanel id={id} status={status} />}
      <InvoiceHistory events={events} />
    </Page>
  );
};
