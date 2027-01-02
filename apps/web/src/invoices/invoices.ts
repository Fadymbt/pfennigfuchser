import type { Totals } from '@pfennigfuchser/einvoice';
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

export type InvoiceSummary = {
  id: string;
  type: 'invoice' | 'cancellation';
  status: 'draft' | 'pending' | 'sent' | 'paid' | 'cancelled';
  isOverdue: boolean;
  number: string | null;
  createdAt: string;
  issueDate: string | null;
  dueDate: string | null;
  client: Reference;
  department: Reference;
  grossCents: number;
};

type OtherDocument = { id: string; number: string | null };

type InvoiceEvent = {
  id: string;
  action:
    | 'created'
    | 'submitted'
    | 'returned'
    | 'sent'
    | 'paid'
    | 'unpaid'
    | 'cancelled';
  comment: string | null;
  createdAt: string;
  userName: string | null; // empty if the account is deleted
};

export type Invoice = InvoiceSummary &
  InvoiceValues &
  Totals & {
    version: number;
    seller: { isSmallBusiness: boolean };
    buyer: { name: string; street: string; postalCode: string; city: string };
    cancels: OtherDocument | null;
    cancelledBy: OtherDocument | null;
    events: InvoiceEvent[];
  };

export const statusFilters = [
  'draft',
  'pending',
  'sent',
  'overdue',
  'paid',
  'cancelled',
] as const;

export type StatusFilter = (typeof statusFilters)[number];

const pathOf = (businessId: string) => `/businesses/${businessId}/invoices`;

const keyOf = (businessId: string) => [...businessKey(businessId), 'invoices'];

type InvoiceQuery = {
  search: string;
  status: StatusFilter | undefined;
  page: number;
};

export const useInvoices = (
  businessId: string,
  { search, status, page }: InvoiceQuery,
) =>
  useQuery({
    queryKey: [...keyOf(businessId), 'list', search, status, page],
    queryFn: async () => {
      const query = new URLSearchParams({
        search,
        page: page.toString(),
        ...(status && { status }),
      });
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

type InvoiceAction =
  | { action: 'submit' | 'cancel' }
  | { action: 'return'; comment: string | null }
  | { action: 'send'; version: number }
  | { action: 'pay'; isPaid: boolean };

/** Moves an invoice to its next status. */
export const useInvoiceAction = (businessId: string, id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ action, ...body }: InvoiceAction) => {
      const path = `${pathOf(businessId)}/${id}`;
      return (await (action === 'pay'
        ? put(`${path}/payment`, body)
        : post(
            `${path}/${action}`,
            // Without a body, the API would refuse an empty JSON object.
            Object.keys(body).length > 0 ? body : undefined,
          ))) as Invoice;
    },
    onSuccess: useStoreInvoice(businessId),
    // Maybe somebody else was faster, so show what is true now.
    onError: () =>
      queryClient.invalidateQueries({ queryKey: keyOf(businessId) }),
  });
};
