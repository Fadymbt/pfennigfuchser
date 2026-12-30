import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { useUser } from '@/auth/user';
import { useBusinesses } from '@/business/business';
import { ButtonLink } from './components/button-link';
import { Actions, Page, PageMessage } from './components/page';

export const HomePage = () => {
  const { t } = useTranslation();
  const { data: user } = useUser();
  const { data: businesses, isPending } = useBusinesses();

  if (isPending) return <PageMessage>{t('common.loading')}</PageMessage>;
  if (!businesses) {
    return <PageMessage role="alert">{t('common.serverDown')}</PageMessage>;
  }

  const [first] = businesses;
  if (first && businesses.length === 1)
    return <Navigate to={first.id} replace />;

  return (
    <Page
      title={t('home.title')}
      heading={t('home.welcome', { name: user?.name })}
    >
      <p>{t(first ? 'home.choose' : 'home.next')}</p>
      <Actions>
        {businesses.map(({ id, name }) => (
          <ButtonLink key={id} variant="outline" to={id}>
            {name}
          </ButtonLink>
        ))}
        <ButtonLink to="new">{t('business.add')}</ButtonLink>
      </Actions>
    </Page>
  );
};
