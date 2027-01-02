import type { ReactNode } from 'react';

type PanelProps = { title: string; text?: string; children?: ReactNode };

/** A titled white box on a page. */
export const Panel = ({ title, text, children }: PanelProps) => (
  <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 rounded-xl bg-card p-6 text-sm ring-1 ring-foreground/10">
    <div className="grid gap-1">
      <h2>{title}</h2>
      {text && (
        <p className="wrap-anywhere whitespace-pre-line text-muted-foreground">
          {text}
        </p>
      )}
    </div>
    {children}
  </section>
);

type RowProps = {
  title: ReactNode;
  text?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
};

/** One entry of a list in a panel. The children open below it. */
export const Row = ({ title, text, actions, children }: RowProps) => (
  <div className="grid gap-5 border-t pt-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 wrap-anywhere whitespace-pre-line">
        <h3>{title}</h3>
        {text && <p className="text-muted-foreground">{text}</p>}
      </div>
      {actions}
    </div>
    {children}
  </div>
);
