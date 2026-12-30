import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation, useParams } from 'react-router';
import { useUser } from '@/auth/user';
import { NotFoundPage } from '@/not-found-page';
import { type Language, setLanguage } from '.';

// Turns /de/login into /en/login. Other addresses stay the same.
export const translatePath = (pathname: string, language: Language) =>
  pathname.replace(/^\/(de|en)(?=\/|$)/, `/${language}`);

// The address decides the language of every page.
export const LanguageFromUrl = () => {
  const { i18n } = useTranslation();
  const { language } = useParams();
  const isKnown = language === 'de' || language === 'en';

  useEffect(() => {
    if (isKnown) setLanguage(language);
  }, [isKnown, language]);

  if (!isKnown) return <NotFoundPage />;
  return i18n.language === language ? <Outlet /> : null;
};

// Inside the app, a link from a colleague opens in the language of your own
// account: /de/app/… becomes /en/app/….
export const AccountLanguage = () => {
  const { pathname, search, hash } = useLocation();
  const { data: user } = useUser();
  const own = user ? translatePath(pathname, user.locale) : pathname;

  return own === pathname ? (
    <Outlet />
  ) : (
    <Navigate to={own + search + hash} replace />
  );
};

// Sends an address without a language, such as /login, to /de/login.
export const AddLanguage = () => {
  const { i18n } = useTranslation();
  const { pathname, search, hash } = useLocation();
  const page = pathname === '/' ? '' : pathname;

  return <Navigate to={`/${i18n.language}${page}${search}${hash}`} replace />;
};
