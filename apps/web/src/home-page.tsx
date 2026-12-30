import { useTranslation } from 'react-i18next';
import { useUser } from '@/auth/user';
import { Page } from './components/page';

export const HomePage = () => {
  const { t } = useTranslation();
  const { data: user } = useUser();

  return (
    <Page
      title={t('home.title')}
      heading={t('home.welcome', { name: user?.name })}
    >
      <p>{t('home.next')}</p>
    </Page>
  );
};
