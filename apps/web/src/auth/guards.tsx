import { Navigate, Outlet } from 'react-router';
import { useUser } from './user';

// These only decide which page to show. The API checks every request itself.
const Guard = ({ allow, otherwise }: { allow: boolean; otherwise: string }) => {
  const { data: user, isPending, isError } = useUser();

  if (isPending) return <p className="p-8">Loading…</p>;
  if (isError) {
    return (
      <p role="alert" className="p-8">
        The server cannot be reached. Please reload the page.
      </p>
    );
  }

  return (user !== null) === allow ? (
    <Outlet />
  ) : (
    <Navigate to={otherwise} replace />
  );
};

export const RequireLogin = () => <Guard allow otherwise="/login" />;

export const RequireLogout = () => <Guard allow={false} otherwise="/app" />;
