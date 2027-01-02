import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { get, put, retryIfNoAnswer } from '@/lib/api';

export type ManagedBusiness = {
  id: string;
  name: string;
  createdAt: string;
  isSuspended: boolean;
  owners: { name: string; email: string }[];
  userCount: number;
  sentInvoiceCount: number;
};

type ManagedBusinesses = {
  totals: { businesses: number; suspended: number; users: number };
  found: number;
  pageCount: number;
  businesses: ManagedBusiness[];
};

const manageKey = ['manage'];

export const useManagedBusinesses = (search: string, page: number) =>
  useQuery({
    queryKey: [...manageKey, search, page],
    queryFn: async () => {
      const query = new URLSearchParams({ search, page: page.toString() });
      return (await get(
        `/manage/businesses?${query.toString()}`,
      )) as ManagedBusinesses;
    },
    retry: retryIfNoAnswer,
    placeholderData: keepPreviousData, // no flicker between two pages
  });

export const useSuspend = (businessId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (isSuspended: boolean) =>
      put(`/manage/businesses/${businessId}/suspension`, { isSuspended }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: manageKey }),
  });
};
