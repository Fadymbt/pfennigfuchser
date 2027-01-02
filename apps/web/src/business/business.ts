import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useOutletContext } from 'react-router';
import { get, post, put, retryIfNoAnswer } from '@/lib/api';

export const roles = ['owner', 'approver', 'editor', 'viewer'] as const;

export type Role = (typeof roles)[number];

export type BusinessDetails = {
  name: string;
  street: string;
  postalCode: string;
  city: string;
  taxNumber: string | null;
  vatId: string | null;
  isSmallBusiness: boolean;
  iban: string | null;
  bic: string | null;
  paymentTermDays: number;
  contactName: string;
  contactEmail: string;
  contactPhone: string | null;
};

type Membership = {
  id: string;
  name: string;
  role: Role;
};

export type Business = BusinessDetails & Membership & { isSuspended: boolean };

/** Viewers can only read, and so can everybody while it is suspended. */
export const canWrite = ({ role, isSuspended }: Business) =>
  role !== 'viewer' && !isSuspended;

/** Approvers and owners send invoices. */
export const canApprove = (business: Business) =>
  canWrite(business) && business.role !== 'editor';

export const businessesKey = ['businesses'];
export const businessKey = (id: string) => [...businessesKey, id];

export const useBusinesses = () =>
  useQuery({
    queryKey: businessesKey,
    queryFn: async () => (await get('/businesses')) as Membership[],
  });

export const useBusiness = (id: string) =>
  useQuery({
    queryKey: businessKey(id),
    queryFn: async () => (await get(`/businesses/${id}`)) as Business,
    retry: retryIfNoAnswer,
  });

/** The business whose pages are open. BusinessArea has loaded it already. */
export const useCurrentBusiness = () => useOutletContext<Business>();

const useStoreBusiness = () => {
  const queryClient = useQueryClient();

  return (business: Business) => {
    queryClient.setQueryData(businessKey(business.id), business);
    return queryClient.invalidateQueries({
      queryKey: businessesKey,
      exact: true,
    });
  };
};

export const useCreateBusiness = () =>
  useMutation({
    mutationFn: async (details: BusinessDetails) =>
      (await post('/businesses', details)) as Business,
    onSuccess: useStoreBusiness(),
  });

export const useSaveBusiness = (id: string) =>
  useMutation({
    mutationFn: async (details: BusinessDetails) =>
      (await put(`/businesses/${id}`, details)) as Business,
    onSuccess: useStoreBusiness(),
  });
