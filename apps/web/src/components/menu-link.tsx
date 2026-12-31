import { CheckIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { DropdownMenuItem } from './ui/dropdown-menu';

type MenuLinkProps = { to: string; isCurrent?: boolean; children: ReactNode };

/** A link in a dropdown menu. */
export const MenuLink = ({
  to,
  isCurrent = false,
  children,
}: MenuLinkProps) => (
  <DropdownMenuItem
    className="text-inherit no-underline wrap-anywhere"
    render={<Link to={to} aria-current={isCurrent ? 'true' : undefined} />}
  >
    {children}
    {isCurrent && <CheckIcon className="ml-auto" />}
  </DropdownMenuItem>
);
