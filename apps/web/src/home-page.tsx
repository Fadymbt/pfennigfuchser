import { useTranslation } from 'react-i18next';
import { useUser } from '@/auth/user';

export const HomePage = () => {
  const { t } = useTranslation();
  const { data: user } = useUser();

  return (
    <main className="mx-auto max-w-2xl p-8">
      <title>{`${t('home.title')} · Pfennigfuchser`}</title>
      <h1 className="text-3xl font-bold">
        {t('home.welcome', { name: user?.name })}
      </h1>
      <p className="mt-2">{t('home.next')}</p>
    </main>
  );
};
