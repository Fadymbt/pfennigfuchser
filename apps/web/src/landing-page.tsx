import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { buttonVariants } from '@/components/ui/button';

export const LandingPage = () => {
  const { t } = useTranslation();

  return (
    <main className="mx-auto max-w-2xl p-8">
      <title>Pfennigfuchser</title>
      <h1 className="text-3xl font-bold">Pfennigfuchser</h1>
      <p className="mt-2 text-lg">{t('landing.slogan')}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link className={buttonVariants({ size: 'lg' })} to="/sign-up">
          {t('auth.signUp')}
        </Link>
        <Link
          className={buttonVariants({ size: 'lg', variant: 'outline' })}
          to="/login"
        >
          {t('auth.login')}
        </Link>
      </div>
      <p className="mt-8">
        <a
          className="underline"
          href="https://github.com/Fadymbt/pfennigfuchser"
        >
          {t('landing.code')}
        </a>
      </p>
    </main>
  );
};
