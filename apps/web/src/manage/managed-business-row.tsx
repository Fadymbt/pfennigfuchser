import { useTranslation } from 'react-i18next';
import { ConfirmButton } from '@/components/confirm-button';
import { ErrorMessage } from '@/components/form';
import { Row } from '@/components/panel';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import { type ManagedBusiness, useSuspend } from './manage';

type ManagedBusinessRowProps = { business: ManagedBusiness };

export const ManagedBusinessRow = ({ business }: ManagedBusinessRowProps) => {
  const { t, i18n } = useTranslation();
  const {
    id,
    name,
    createdAt,
    isSuspended,
    owners,
    userCount,
    sentInvoiceCount,
  } = business;
  const suspend = useSuspend(id);
  const date = formatDate(new Date(createdAt), i18n.language);
  const facts = [
    t('manage.signedUp', { date }),
    t('manage.users', { count: userCount }),
    t('manage.sentInvoices', { count: sentInvoiceCount }),
    ...(isSuspended ? [t('manage.suspended')] : []),
  ];

  return (
    <Row
      title={name}
      text={
        <>
          {t('manage.owner', {
            owners: owners
              .map(({ name, email }) => `${name} (${email})`)
              .join(', '),
          })}
          <br />
          {facts.join(' · ')}
        </>
      }
      actions={
        isSuspended ? (
          <Button
            variant="outline"
            aria-label={t('manage.restoreFor', { name })}
            disabled={suspend.isPending}
            onClick={() => {
              suspend.mutate(false);
            }}
          >
            {t('manage.restore')}
          </Button>
        ) : (
          <ConfirmButton
            label={t('manage.suspend')}
            description={t('manage.suspendFor', { name })}
            question={t('manage.suspendQuestion', { name })}
            isPending={suspend.isPending}
            onConfirm={() => {
              suspend.mutate(true);
            }}
          />
        )
      }
    >
      <ErrorMessage error={suspend.error} />
    </Row>
  );
};
