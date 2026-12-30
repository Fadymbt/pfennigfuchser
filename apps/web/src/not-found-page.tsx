import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Page } from './components/page';

export const NotFoundPage = () => {
  const { t } = useTranslation();

  return (
    <Page title={t('notFound.title')}>
      <p>{t('notFound.text')}</p>
      <p>
        <Link to="/">{t('notFound.back')}</Link>
      </p>
    </Page>
  );
};
