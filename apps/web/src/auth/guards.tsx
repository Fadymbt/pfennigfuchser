import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router';
import { useUser } from './user';

// These only decide which page to show. The API checks every request itself.
const Guard = ({ allow, otherwise }: { allow: boolean; otherwise: string }) => {
  const { t } = useTranslation();
  const { data: user, isPending, isError } = useUser();

  if (isPending) return <p className="p-8">{t('common.loading')}</p>;
  if (isError) {
    return (
      <p role="alert" className="p-8">
        {t('common.serverDown')}
      </p>
    );
  }

  return (user !== null) === allow ? (
    <Outlet />
  ) : (
    <Navigate to={otherwise} replace />
  );
};

const useLanguagePath = () => `/${useTranslation().i18n.language}`;

// Remembers the page in the address, so a shared link still works after login.
export const RequireLogin = () => {
  const { pathname, search, hash } = useLocation();
  const start = useLanguagePath();
  const page = pathname + search + hash;
  const next =
    page === `${start}/app` ? '' : `?next=${encodeURIComponent(page)}`;

  return <Guard allow otherwise={`${start}/login${next}`} />;
};

export const RequireLogout = () => {
  const [params] = useSearchParams();
  const start = useLanguagePath();
  const next = params.get('next') ?? '';

  // Only pages of this app. A link like //evil.example must not work.
  return (
    <Guard
      allow={false}
      otherwise={/^\/\w/.test(next) ? next : `${start}/app`}
    />
  );
};
