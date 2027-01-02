import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { ComponentType } from 'react';
import { businessKey } from '@/business/business';
import { get, post, put, retryIfNoAnswer } from '@/lib/api';

// Clients and products work the same way: a list with a search, a form, and
// an archive. These types and hooks serve both.
export type Kind = 'clients' | 'products';

export type Entry<Values> = Values & {
  id: string;
  name: string;
  isArchived: boolean;
};

/** What is different between clients and products. */
export type Catalog<Values> = {
  kind: Kind;
  Summary: ComponentType<{ entry: Entry<Values> }>;
  Fields: ComponentType<{ values?: Values }>;
  read: (input: Record<string, string>) => Values;
};

type List<Values> = {
  found: number;
  pageCount: number;
  entries: Entry<Values>[];
};

type View = {
  search: string;
  page: number;
  archived: boolean;
  pageSize?: number;
};

const pathOf = (businessId: string, kind: Kind) =>
  `/businesses/${businessId}/${kind}`;

const keyOf = (businessId: string, kind: Kind) => [
  ...businessKey(businessId),
  kind,
];

export const useEntries = <Values>(
  businessId: string,
  kind: Kind,
  { search, page, archived, pageSize = 20 }: View,
) =>
  useQuery({
    queryKey: [
      ...keyOf(businessId, kind),
      'list',
      search,
      page,
      archived,
      pageSize,
    ],
    queryFn: async (): Promise<List<Values>> => {
      const query = new URLSearchParams({
        search,
        page: page.toString(),
        archived: archived.toString(),
        pageSize: pageSize.toString(),
      });
      const { [kind]: entries, ...list } = (await get(
        `${pathOf(businessId, kind)}?${query.toString()}`,
      )) as Omit<List<Values>, 'entries'> & Record<Kind, Entry<Values>[]>;
      return { ...list, entries };
    },
    retry: retryIfNoAnswer,
    placeholderData: keepPreviousData, // no flicker between two pages
  });

/** All active entries, for the choices of a select field. */
export const useChoices = <Values>(businessId: string, kind: Kind) =>
  useEntries<Values>(businessId, kind, {
    search: '',
    page: 1,
    archived: false,
    pageSize: 500,
  });

export const useEntry = <Values>(businessId: string, kind: Kind, id: string) =>
  useQuery({
    queryKey: [...keyOf(businessId, kind), 'entry', id],
    queryFn: async () =>
      (await get(`${pathOf(businessId, kind)}/${id}`)) as Entry<Values>,
    retry: retryIfNoAnswer,
  });

const useChange = <Input>(
  businessId: string,
  kind: Kind,
  change: (path: string, input: Input) => Promise<unknown>,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Input) => change(pathOf(businessId, kind), input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: keyOf(businessId, kind) }),
  });
};

export const useCreateEntry = <Values extends object>(
  businessId: string,
  kind: Kind,
) => useChange(businessId, kind, (path, values: Values) => post(path, values));

export const useSaveEntry = <Values>(businessId: string, kind: Kind) =>
  useChange(businessId, kind, (path, { id, ...entry }: Entry<Values>) =>
    put(`${path}/${id}`, entry),
  );
