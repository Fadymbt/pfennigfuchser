import { useTranslation } from 'react-i18next';
import { CopyField } from '@/components/copy-field';
import { ErrorMessage, Field, Form } from '@/components/form';
import { Panel, Row } from '@/components/panel';
import { Button } from '@/components/ui/button';
import { AccessFields, readAccess } from './access-fields';
import {
  type Department,
  type Invitation,
  useInvite,
  useWithdrawInvitation,
} from './team';

type InvitationsProps = {
  businessId: string;
  invitations: Invitation[];
  departments: Department[];
};

export const Invitations = ({
  businessId,
  invitations,
  departments,
}: InvitationsProps) => {
  const { t, i18n } = useTranslation();
  const invite = useInvite(businessId);
  const withdraw = useWithdrawInvitation(businessId);
  const active = departments.filter(({ isArchived }) => !isArchived);
  const formatDate = new Intl.DateTimeFormat(
    i18n.language === 'de' ? 'de-DE' : 'en-GB',
    { dateStyle: 'medium' },
  );

  const describe = ({ role, expiresAt }: Invitation) => {
    const date = new Date(expiresAt);
    const isExpired = date < new Date();

    return `${t(`team.roles.${role}`)} · ${t(
      isExpired ? 'team.expired' : 'team.validUntil',
      { date: formatDate.format(date) },
    )}`;
  };

  return (
    <Panel title={t('team.invite')} text={t('team.inviteText')}>
      <Form
        // A new key empties the form after each invitation.
        key={invite.data?.token}
        submitLabel={t('team.createLink')}
        isPending={invite.isPending}
        error={invite.error}
        onSubmit={({ email = '' }, form) => {
          invite.mutate({ email, ...readAccess(form, active) });
        }}
      >
        <Field label={t('auth.email')} name="email" type="email" />
        <AccessFields
          value={{ role: 'editor', departmentIds: [] }}
          departments={active}
        />
      </Form>

      {invite.data && (
        <CopyField
          label={t('team.link', { email: invite.variables.email })}
          hint={t('team.linkHint')}
          value={`${window.location.origin}/invite/${invite.data.token}`}
        />
      )}

      {invitations.map((invitation) => (
        <Row
          key={invitation.id}
          title={invitation.email}
          text={describe(invitation)}
          actions={
            <Button
              variant="outline"
              aria-label={t('team.withdrawFor', { email: invitation.email })}
              disabled={withdraw.isPending}
              onClick={() => {
                withdraw.mutate(invitation.id);
              }}
            >
              {t('team.withdraw')}
            </Button>
          }
        />
      ))}
      <ErrorMessage error={withdraw.error} />
    </Panel>
  );
};
