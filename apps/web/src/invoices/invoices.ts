import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { businessKey } from '@/business/business';
import type { Product } from '@/catalog/products';
import { del, get, post, put, retryIfNoAnswer } from '@/lib/api';

export type Line = {
  description: string;
  quantityThousandths: number;
  unit: Product['unit'];
  unitPriceCents: number;
  vatRate: Product['vatRate'];
};

export type InvoiceValues = {
  clientId: string;
  departmentId: string;
  serviceStart: string;
  serviceEnd: string | null;
  paymentTermDays: number;
  note: string | null;
  lines: Line[];
};

type Reference = { id: string; name: string };

type InvoiceSummary = {
  id: string;
  status: 'draft' | 'pending' | 'sent' | 'paid' | 'cancelled';
  createdAt: string;
  client: Reference;
  department: Reference;
  netCents: number;
  grossCents: number;
};

export type Invoice = InvoiceSummary & InvoiceValues;

const pathOf = (businessId: string) => `/businesses/${businessId}/invoices`;

const keyOf = (businessId: string) => [...businessKey(businessId), 'invoices'];

export const useInvoices = (businessId: string, search: string, page: number) =>
  useQuery({
    queryKey: [...keyOf(businessId), 'list', search, page],
    queryFn: async () => {
      const query = new URLSearchParams({ search, page: page.toString() });
      return (await get(`${pathOf(businessId)}?${query.toString()}`)) as {
        found: number;
        pageCount: number;
        invoices: InvoiceSummary[];
      };
    },
    retry: retryIfNoAnswer,
    placeholderData: keepPreviousData, // no flicker between two pages
  });

export const useInvoice = (businessId: string, id: string) =>
  useQuery({
    queryKey: [...keyOf(businessId), 'invoice', id],
    queryFn: async () => (await get(`${pathOf(businessId)}/${id}`)) as Invoice,
    retry: retryIfNoAnswer,
  });

/** The departments in which the user can write invoices. */
export const useOwnDepartments = (businessId: string) =>
  useQuery({
    queryKey: [...businessKey(businessId), 'own-departments'],
    queryFn: async () =>
      (await get(`${pathOf(businessId)}/departments`)) as Reference[],
    retry: retryIfNoAnswer,
  });

const useStoreInvoice = (businessId: string) => {
  const queryClient = useQueryClient();

  return (invoice: Invoice) => {
    queryClient.setQueryData(
      [...keyOf(businessId), 'invoice', invoice.id],
      invoice,
    );
    return queryClient.invalidateQueries({
      queryKey: [...keyOf(businessId), 'list'],
    });
  };
};

export const useCreateInvoice = (businessId: string) =>
  useMutation({
    mutationFn: async (values: InvoiceValues) =>
      (await post(pathOf(businessId), values)) as Invoice,
    onSuccess: useStoreInvoice(businessId),
  });

export const useSaveInvoice = (businessId: string, id: string) =>
  useMutation({
    mutationFn: async (values: InvoiceValues) =>
      (await put(`${pathOf(businessId)}/${id}`, values)) as Invoice,
    onSuccess: useStoreInvoice(businessId),
  });

export const useDeleteInvoice = (businessId: string, id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => del(`${pathOf(businessId)}/${id}`),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: [...keyOf(businessId), 'list'],
      }),
  });
};
