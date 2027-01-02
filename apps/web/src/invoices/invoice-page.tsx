import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { canWrite, useCurrentBusiness } from '@/business/business';
import { ConfirmButton } from '@/components/confirm-button';
import { ErrorMessage } from '@/components/form';
import { Page, PageMessage } from '@/components/page';
import { ApiError } from '@/lib/api';
import { NotFoundPage } from '@/not-found-page';
import { InvoiceForm } from './invoice-form';
import { useDeleteInvoice, useInvoice, useSaveInvoice } from './invoices';

export const InvoicePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { invoiceId = '' } = useParams();
  const business = useCurrentBusiness();
  const { data: invoice, error } = useInvoice(business.id, invoiceId);
  const save = useSaveInvoice(business.id, invoiceId);
  const remove = useDeleteInvoice(business.id, invoiceId);

  if (!invoice) {
    if (!error) return <PageMessage>{t('common.loading')}</PageMessage>;
    return error instanceof ApiError && [400, 404].includes(error.status) ? (
      <NotFoundPage />
    ) : (
      <PageMessage role="alert">{t('common.serverDown')}</PageMessage>
    );
  }
  const isEditable = canWrite(business) && invoice.status === 'draft';

  return (
    <Page title={t('invoices.draftFor', { client: invoice.client.name })}>
      <InvoiceForm
        key={invoice.id}
        invoice={invoice}
        isPending={save.isPending}
        error={save.error}
        {...(save.isSuccess && { success: t('business.saved') })}
        readOnly={!isEditable}
        onChange={() => {
          if (save.isSuccess) save.reset();
        }}
        onSubmit={(values) => {
          save.mutate(values);
        }}
      />
      {isEditable && (
        <ConfirmButton
          label={t('invoices.delete')}
          question={t('invoices.deleteQuestion')}
          isPending={remove.isPending}
          onConfirm={() => {
            remove.mutate(undefined, {
              onSuccess: () => void navigate('../invoices', { replace: true }),
            });
          }}
        />
      )}
      <ErrorMessage error={remove.error} />
    </Page>
  );
};
