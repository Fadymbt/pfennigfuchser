import { Link, Outlet } from 'react-router';
import { SettingsMenu } from './settings-menu';

export const Layout = () => (
  <>
    <header className="flex items-center justify-between border-b px-4 py-3">
      <Link className="font-bold" to="/">
        Pfennigfuchser
      </Link>
      <SettingsMenu />
    </header>
    <Outlet />
  </>
);
