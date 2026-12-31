import { useTranslation } from 'react-i18next';
import { Navigate, Outlet } from 'react-router';
import { useCurrentBusiness } from '@/business/business';
import { PageMessage } from '@/components/page';
import { type CurrentTeam, useTeam } from './team';

const LoadTeam = ({ businessId }: { businessId: string }) => {
  const { t } = useTranslation();
  const { data: team, isPending } = useTeam(businessId);

  if (isPending) return <PageMessage>{t('common.loading')}</PageMessage>;
  if (!team) {
    return <PageMessage role="alert">{t('common.serverDown')}</PageMessage>;
  }
  return <Outlet context={{ ...team, businessId } satisfies CurrentTeam} />;
};

// The frame around the pages that only owners can open.
export const TeamArea = () => {
  const { id, role } = useCurrentBusiness();

  return role === 'owner' ? (
    <LoadTeam businessId={id} />
  ) : (
    <Navigate to="settings" replace />
  );
};
