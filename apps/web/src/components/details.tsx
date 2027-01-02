import type { ReactNode } from 'react';

type DetailsProps = {
  rows: { label: string; value: ReactNode }[];
};

/** Names and values that can only be read. Rows without a value are left out. */
export const Details = ({ rows }: DetailsProps) => (
  <dl className="grid gap-5 sm:grid-cols-2">
    {rows
      .filter(({ value }) => Boolean(value))
      .map(({ label, value }) => (
        <div key={label} className="min-w-0 wrap-anywhere whitespace-pre-line">
          <dt className="text-muted-foreground">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
  </dl>
);
