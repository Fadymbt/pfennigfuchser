import type { ComponentProps, ReactNode } from 'react';
import { Alert, AlertDescription } from './ui/alert';
import { Card, CardContent } from './ui/card';

type PageProps = {
  title: string;
  heading?: string; // when it differs from the title of the browser tab
  badge?: ReactNode; // beside the heading
  card?: boolean; // small and centered, for short forms
  children: ReactNode;
};

export const Page = ({
  title,
  heading = title,
  badge,
  card = false,
  children,
}: PageProps) => {
  const content = (
    <>
      {badge ? (
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 wrap-anywhere">{heading}</h1>
          {/* Screen readers read it again when it changes. */}
          <span aria-live="polite">{badge}</span>
        </div>
      ) : (
        <h1>{heading}</h1>
      )}
      {children}
    </>
  );

  return (
    <main
      className={
        card
          ? 'mx-auto w-full max-w-sm px-4 py-16'
          : 'mx-auto grid w-full max-w-3xl gap-6 px-4 py-10'
      }
    >
      <title>
        {title === 'Pfennigfuchser' ? title : `${title} · Pfennigfuchser`}
      </title>
      {card ? (
        <Card>
          <CardContent className="grid gap-6">{content}</CardContent>
        </Card>
      ) : (
        content
      )}
    </main>
  );
};

/** A row of buttons that wraps on small screens. */
export const Actions = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap gap-3">{children}</div>
);

/** A message above the page. */
export const Notice = ({ children }: { children: ReactNode }) => (
  <aside className="mx-auto w-full max-w-3xl px-4 pt-6">
    <Alert role="note">
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  </aside>
);

/** A short text in place of a page, such as "Loading". */
export const PageMessage = (props: ComponentProps<'p'>) => (
  <p className="p-8" {...props} />
);
