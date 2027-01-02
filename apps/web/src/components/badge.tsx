import { cn } from 'cn';

const tones = {
  neutral: 'bg-badge-neutral text-badge-neutral-foreground',
  info: 'bg-badge-info text-badge-info-foreground',
  success: 'bg-badge-success text-badge-success-foreground',
  warning: 'bg-badge-warning text-badge-warning-foreground',
  danger: 'bg-badge-danger text-badge-danger-foreground',
};

export type Tone = keyof typeof tones;

type BadgeProps = { tone: Tone; label: string };

/** A short status. The text says it too, so nobody has to rely on the color. */
export const Badge = ({ tone, label }: BadgeProps) => (
  <span
    className={cn(
      'inline-block rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap',
      tones[tone],
    )}
  >
    {label}
  </span>
);
