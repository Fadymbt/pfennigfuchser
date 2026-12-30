import type { VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Link, type LinkProps } from 'react-router';
import { buttonVariants } from './ui/button';

type ButtonLinkProps = Omit<LinkProps, 'className'> &
  VariantProps<typeof buttonVariants>;

/** Looks like a button, but opens a page. */
export const ButtonLink = ({ variant, size, ...link }: ButtonLinkProps) => (
  <Link className={cn(buttonVariants({ variant, size }))} {...link} />
);
