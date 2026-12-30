import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router';
import { useUser } from './user';

const HOME = '/app';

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

// Remembers the page in the address, so a shared link still works after login.
export const RequireLogin = () => {
  const { pathname, search, hash } = useLocation();
  const page = pathname + search + hash;
  const login =
    page === HOME ? '/login' : `/login?next=${encodeURIComponent(page)}`;

  return <Guard allow otherwise={login} />;
};

export const RequireLogout = () => {
  const [params] = useSearchParams();
  const next = params.get('next') ?? HOME;

  // Only pages of this app. A link like //evil.example must not work.
  return <Guard allow={false} otherwise={/^\/\w/.test(next) ? next : HOME} />;
};
