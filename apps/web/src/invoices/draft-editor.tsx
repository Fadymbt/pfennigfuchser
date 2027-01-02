import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useCurrentBusiness } from '@/business/business';
import { ConfirmButton } from '@/components/confirm-button';
import { ErrorMessage } from '@/components/form';
import { InvoiceForm } from './invoice-form';
import { type Invoice, useDeleteInvoice, useSaveInvoice } from './invoices';
import { SendPanel } from './send-panel';

export const DraftEditor = ({ invoice }: { invoice: Invoice }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const business = useCurrentBusiness();
  const save = useSaveInvoice(business.id, invoice.id);
  const remove = useDeleteInvoice(business.id, invoice.id);
  const [hasChanges, setHasChanges] = useState(false);
  // The form keeps what it has loaded, even if somebody else saves a change.
  const [version, setVersion] = useState(invoice.version);

  return (
    <>
      <InvoiceForm
        invoice={invoice}
        isPending={save.isPending}
        error={save.error}
        {...(save.isSuccess && { success: t('business.saved') })}
        onChange={() => {
          setHasChanges(true);
          if (save.isSuccess) save.reset();
        }}
        onSubmit={(values) => {
          setHasChanges(false);
          save.mutate(values, {
            onSuccess: (saved) => {
              setVersion(saved.version);
            },
            onError: () => {
              setHasChanges(true);
            },
          });
        }}
      />
      <SendPanel
        invoice={invoice}
        version={version}
        hasChanges={hasChanges || save.isPending}
      />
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
      <ErrorMessage error={remove.error} />
    </>
  );
};
