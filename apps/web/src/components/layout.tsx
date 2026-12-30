import { Link, Outlet } from 'react-router';
import { SettingsMenu } from '@/settings-menu';

export const Layout = () => (
  <>
    <header className="on-navy flex items-center justify-between px-4 py-2">
      <Link className="font-semibold text-foreground no-underline" to="/">
        Pfennigfuchser
      </Link>
      <SettingsMenu />
    </header>
    <Outlet />
  </>
);
