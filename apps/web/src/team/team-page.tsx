import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { useCurrentBusiness } from '@/business/business';
import { Page, PageMessage } from '@/components/page';
import { Departments } from './departments';
import { Invitations } from './invitations';
import { Members } from './members';
import { useTeam } from './team';

const OwnerTeamPage = ({ businessId }: { businessId: string }) => {
  const { t } = useTranslation();
  const { data: team, isPending } = useTeam(businessId);

  if (isPending) return <PageMessage>{t('common.loading')}</PageMessage>;
  if (!team) {
    return <PageMessage role="alert">{t('common.serverDown')}</PageMessage>;
  }

  return (
    <Page title={t('team.title')}>
      <Members businessId={businessId} {...team} />
      <Invitations businessId={businessId} {...team} />
      <Departments businessId={businessId} {...team} />
    </Page>
  );
};

export const TeamPage = () => {
  const { id, role } = useCurrentBusiness();

  return role === 'owner' ? (
    <OwnerTeamPage businessId={id} />
  ) : (
    <Navigate to="../settings" replace />
  );
};
