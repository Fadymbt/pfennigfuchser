import { useTranslation } from 'react-i18next';
import { useLogout, useUser } from '@/auth/user';
import { Button } from '@/components/ui/button';

export const HomePage = () => {
  const { t } = useTranslation();
  const { data: user } = useUser();
  const logout = useLogout();

  return (
    <>
      <title>{`${t('home.title')} · Pfennigfuchser`}</title>
      <header className="flex items-center justify-between border-b px-8 py-4">
        <span className="font-bold">Pfennigfuchser</span>
        <Button
          variant="outline"
          disabled={logout.isPending}
          onClick={() => {
            logout.mutate();
          }}
        >
          {t('auth.logout')}
        </Button>
      </header>
      <main className="mx-auto max-w-2xl p-8">
        <h1 className="text-3xl font-bold">
          {t('home.welcome', { name: user?.name })}
        </h1>
        <p className="mt-2">{t('home.next')}</p>
      </main>
    </>
  );
};
