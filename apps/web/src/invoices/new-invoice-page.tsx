import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { canWrite, useCurrentBusiness } from '@/business/business';
import { Page } from '@/components/page';
import { InvoiceForm } from './invoice-form';
import { useCreateInvoice } from './invoices';

export const NewInvoicePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const business = useCurrentBusiness();
  const create = useCreateInvoice(business.id);

  if (!canWrite(business)) return <Navigate to="../invoices" replace />;

  return (
    <Page title={t('invoices.add')}>
      <InvoiceForm
        isPending={create.isPending}
        error={create.error}
        onSubmit={(values) => {
          create.mutate(values, {
            onSuccess: ({ id }) =>
              void navigate(`../invoices/${id}`, { replace: true }),
          });
        }}
      />
    </Page>
  );
};
