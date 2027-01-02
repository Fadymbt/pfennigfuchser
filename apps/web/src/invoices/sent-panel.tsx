import { useTranslation } from 'react-i18next';
import { useCurrentBusiness } from '@/business/business';
import { ConfirmButton } from '@/components/confirm-button';
import { ErrorMessage } from '@/components/form';
import { Actions } from '@/components/page';
import { Panel } from '@/components/panel';
import { Button } from '@/components/ui/button';
import { type Invoice, useInvoiceAction } from './invoices';

/** What an approver can still do with an invoice after sending. */
export const SentPanel = ({ id, status }: Pick<Invoice, 'id' | 'status'>) => {
  const { t } = useTranslation();
  const business = useCurrentBusiness();
  const act = useInvoiceAction(business.id, id);
  const isPaid = status === 'paid';

  return (
    <Panel title={t('invoices.nextStep')} text={t('invoices.sentText')}>
      <Actions>
        <Button
          variant={isPaid ? 'outline' : 'default'}
          disabled={act.isPending}
          onClick={() => {
            act.mutate({ action: 'pay', isPaid: !isPaid });
          }}
        >
          {t(isPaid ? 'invoices.markUnpaid' : 'invoices.markPaid')}
        </Button>
      </Actions>
      <ConfirmButton
        label={t('invoices.cancel')}
        question={t('invoices.cancelQuestion')}
        isPending={act.isPending}
        onConfirm={() => {
          act.mutate({ action: 'cancel' });
        }}
      />
      <ErrorMessage error={act.error} />
    </Panel>
  );
};
