import { Link } from 'react-router';
import { buttonVariants } from '@/components/ui/button';

export const LandingPage = () => (
  <main className="mx-auto max-w-2xl p-8">
    <title>Pfennigfuchser</title>
    <h1 className="text-3xl font-bold">Pfennigfuchser</h1>
    <p className="mt-2 text-lg">
      Invoices for freelancers in Germany, down to the last cent.
    </p>
    <div className="mt-6 flex flex-wrap gap-3">
      <Link className={buttonVariants({ size: 'lg' })} to="/sign-up">
        Sign up
      </Link>
      <Link
        className={buttonVariants({ size: 'lg', variant: 'outline' })}
        to="/login"
      >
        Log in
      </Link>
    </div>
    <p className="mt-8">
      <a className="underline" href="https://github.com/Fadymbt/pfennigfuchser">
        View the code on GitHub
      </a>
    </p>
  </main>
);
