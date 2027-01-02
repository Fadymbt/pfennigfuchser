import { useEffect } from 'react';
import {
  Link,
  NavigationType,
  Outlet,
  useLocation,
  useNavigationType,
} from 'react-router';
import { SettingsMenu } from '@/settings-menu';

// The browser only does this when it loads a whole new page. After "Back", it
// keeps the old position by itself.
const useScrollToTop = () => {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType === NavigationType.Push) {
      document.documentElement.scrollTop = 0;
    }
  }, [pathname, navigationType]);
};

export const Layout = () => {
  useScrollToTop();

  return (
    <div className="flex min-h-svh flex-col">
      <header className="on-navy sticky top-0 z-10 flex h-(--header-height) items-center justify-between px-4">
        <Link className="font-semibold text-foreground no-underline" to="/">
          Pfennigfuchser
        </Link>
        <SettingsMenu />
      </header>
      <Outlet />
    </div>
  );
};
