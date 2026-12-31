import { useTranslation } from 'react-i18next';
import { Page } from '@/components/page';
import { Invitations } from './invitations';
import { Members } from './members';
import { useCurrentTeam } from './team';

export const TeamPage = () => {
  const { t } = useTranslation();
  const team = useCurrentTeam();

  return (
    <Page title={t('team.title')}>
      <Members {...team} />
      <Invitations {...team} />
    </Page>
  );
};
