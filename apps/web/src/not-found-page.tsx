import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export const NotFoundPage = () => {
  const { t } = useTranslation();

  return (
    <main className="mx-auto max-w-2xl p-8">
      <title>{`${t('notFound.title')} · Pfennigfuchser`}</title>
      <h1 className="text-3xl font-bold">{t('notFound.title')}</h1>
      <p className="mt-2">{t('notFound.text')}</p>
      <p className="mt-6">
        <Link className="underline" to="/">
          {t('notFound.back')}
        </Link>
      </p>
    </main>
  );
};
