import { useSearchParams } from 'react-router';

type ListView = {
  search: string;
  status: string;
  page: number;
  archived: boolean;
};

/** What a list shows is in the address, so "Back", a reload and a shared link
 * keep it. */
export const useListAddress = () => {
  const [params, setParams] = useSearchParams();
  const view: ListView = {
    search: params.get('search') ?? '',
    status: params.get('status') ?? '',
    page: Math.max(1, Math.trunc(Number(params.get('page'))) || 1),
    archived: params.get('archived') === 'true',
  };

  const show = (change: Partial<ListView>) => {
    // A new search starts on the first page.
    const { search, status, page, archived } = { ...view, page: 1, ...change };
    setParams({
      ...(search && { search }),
      ...(status && { status }),
      ...(archived && { archived: 'true' }),
      ...(page > 1 && { page: page.toString() }),
    });
  };

  return { ...view, show };
};
