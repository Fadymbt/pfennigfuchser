import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';
import { useSaveLanguage, useUser } from '@/auth/user';
import { Button } from '@/components/ui/button';
import { setLanguage } from '@/i18n';

const LanguageSwitch = () => {
  const { i18n } = useTranslation();
  const { data: user } = useUser();
  const { mutate: save } = useSaveLanguage();
  const other = i18n.language === 'de' ? 'en' : 'de';

  return (
    <Button
      variant="link"
      lang={other}
      onClick={() => {
        setLanguage(other);
        if (user) save(other);
      }}
    >
      {other === 'de' ? 'Deutsch' : 'English'}
    </Button>
  );
};

export const Layout = () => {
  const { data: user } = useUser();
  const locale = user?.locale;

  // The language saved in the account wins over the one of the browser.
  useEffect(() => {
    if (locale) setLanguage(locale);
  }, [locale]);

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="flex-1">
        <Outlet />
      </div>
      <footer className="p-4 text-center">
        <LanguageSwitch />
      </footer>
    </div>
  );
};
