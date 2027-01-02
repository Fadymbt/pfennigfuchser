import { useTranslation } from 'react-i18next';
import { useCurrentBusiness } from '@/business/business';
import { FieldGroup, Form, LongField } from '@/components/form';
import { type Invoice, useInvoiceAction } from './invoices';

/** Makes an invoice a draft again, so it can be changed. */
export const ReturnForm = ({ id }: Pick<Invoice, 'id'>) => {
  const { t } = useTranslation();
  const business = useCurrentBusiness();
  const act = useInvoiceAction(business.id, id);

  return (
    <Form
      submitLabel={t('invoices.return')}
      submitVariant="outline"
      isPending={act.isPending}
      error={act.error}
      onSubmit={({ comment = '' }) => {
        act.mutate({ action: 'return', comment: comment.trim() || null });
      }}
    >
      <FieldGroup title={t('invoices.returnTitle')}>
        <LongField
          label={t('invoices.comment')}
          name="comment"
          required={false}
          maxLength={1000}
        />
      </FieldGroup>
    </Form>
  );
};
