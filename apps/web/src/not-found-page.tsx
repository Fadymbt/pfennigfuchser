import { Link } from 'react-router';

export const NotFoundPage = () => (
  <main className="mx-auto max-w-2xl p-8">
    <title>Page not found · Pfennigfuchser</title>
    <h1 className="text-3xl font-bold">Page not found</h1>
    <p className="mt-2">
      This page does not exist, or you do not have access to it.
    </p>
    <p className="mt-6">
      <Link className="underline" to="/">
        Go to the start page
      </Link>
    </p>
  </main>
);
