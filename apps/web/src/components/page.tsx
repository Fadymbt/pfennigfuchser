import type { ComponentProps, ReactNode } from 'react';
import { Card, CardContent } from './ui/card';

type PageProps = {
  title: string;
  heading?: string; // when it differs from the title of the browser tab
  card?: boolean; // small and centered, for short forms
  children: ReactNode;
};

export const Page = ({
  title,
  heading = title,
  card = false,
  children,
}: PageProps) => {
  const content = (
    <>
      <h1>{heading}</h1>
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

/** A short text in place of a page, such as "Loading". */
export const PageMessage = (props: ComponentProps<'p'>) => (
  <p className="p-8" {...props} />
);
