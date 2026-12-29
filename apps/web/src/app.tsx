import { buttonVariants } from '@/components/ui/button';

export function App() {
  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-3xl font-bold">Pfennigfuchser</h1>
      <p className="mt-2 text-lg">
        Invoices for freelancers in Germany, down to the last cent.
      </p>
      <a
        className={buttonVariants({ size: 'lg', className: 'mt-6' })}
        href="https://github.com/Fadymbt/pfennigfuchser"
      >
        View the code on GitHub
      </a>
    </main>
  );
}
