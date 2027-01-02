import { useTranslation } from 'react-i18next';
import { canApprove, useCurrentBusiness } from '@/business/business';
import { ConfirmButton } from '@/components/confirm-button';
import { ErrorMessage } from '@/components/form';
import { Actions } from '@/components/page';
import { Panel } from '@/components/panel';
import { Button } from '@/components/ui/button';
import { type Invoice, useInvoiceAction } from './invoices';

type SendPanelProps = {
  invoice: Invoice;
  version: number; // the one that the user sees
  hasChanges?: boolean;
};

/** Approvers send an invoice, editors ask for it. */
export const SendPanel = ({
  invoice,
  version,
  hasChanges = false,
}: SendPanelProps) => {
  const { t } = useTranslation();
  const business = useCurrentBusiness();
  const act = useInvoiceAction(business.id, invoice.id);
  const mayApprove = canApprove(business);

  const text = mayApprove
    ? t('invoices.sendText')
    : invoice.status === 'pending'
      ? t('invoices.pendingText')
      : t('invoices.submitText');

  return (
    <Panel
      title={t('invoices.nextStep')}
      text={hasChanges ? t('invoices.saveFirst') : text}
    >
      {mayApprove ? (
        <ConfirmButton
          label={t('invoices.send')}
          question={t('invoices.sendQuestion')}
          variant="default"
          disabled={hasChanges}
          isPending={act.isPending}
          onConfirm={() => {
            act.mutate({ action: 'send', version });
          }}
        />
      ) : (
        invoice.status === 'draft' && (
          <Actions>
            <Button
              disabled={hasChanges || act.isPending}
              onClick={() => {
                act.mutate({ action: 'submit' });
              }}
            >
              {t('invoices.submit')}
            </Button>
          </Actions>
        )
      )}
      <ErrorMessage error={act.error} />
    </Panel>
  );
};
