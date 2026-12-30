import { useLogout, useUser } from '@/auth/user';
import { Button } from '@/components/ui/button';

export const HomePage = () => {
  const { data: user } = useUser();
  const logout = useLogout();

  return (
    <>
      <title>Home · Pfennigfuchser</title>
      <header className="flex items-center justify-between border-b px-8 py-4">
        <span className="font-bold">Pfennigfuchser</span>
        <Button
          variant="outline"
          disabled={logout.isPending}
          onClick={() => {
            logout.mutate();
          }}
        >
          Log out
        </Button>
      </header>
      <main className="mx-auto max-w-2xl p-8">
        <h1 className="text-3xl font-bold">Welcome, {user?.name}</h1>
        <p className="mt-2">Next, you will add your business here.</p>
      </main>
    </>
  );
};
