import { ChevronsUpDownIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

type SideMenuProps = {
  title: string;
  titleMenu: ReactNode; // opens with a click on the title
  links: ReactNode;
  children: ReactNode;
};

/** The menu stays on the left, or is above the page on small screens. */
export const SideMenu = ({
  title,
  titleMenu,
  links,
  children,
}: SideMenuProps) => (
  <div className="flex flex-1 flex-col md:flex-row">
    <nav
      aria-label={title}
      className="on-navy flex flex-col gap-2 border-t px-2 py-3 md:sticky md:top-(--header-height) md:h-[calc(100svh-var(--header-height))] md:w-60 md:shrink-0 md:overflow-y-auto md:border-t-0"
    >
      <DropdownMenu>
        <DropdownMenuTrigger className="flex min-h-11 items-center justify-between gap-2 rounded-lg border px-3 text-left text-sm font-medium text-foreground hover:bg-muted [&_svg]:size-4 [&_svg]:shrink-0">
          <span className="truncate">{title}</span>
          <ChevronsUpDownIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent>{titleMenu}</DropdownMenuContent>
      </DropdownMenu>
      <div className="flex flex-wrap gap-1 md:flex-col">{links}</div>
    </nav>
    <div className="min-w-0 flex-1">{children}</div>
  </div>
);

type SideMenuLinkProps = { to: string; icon: ReactNode; children: ReactNode };

export const SideMenuLink = ({ to, icon, children }: SideMenuLinkProps) => (
  <NavLink
    to={to}
    className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 font-medium text-sidebar-foreground no-underline hover:bg-muted hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground [&_svg]:size-4.5"
  >
    {icon}
    {children}
  </NavLink>
);
