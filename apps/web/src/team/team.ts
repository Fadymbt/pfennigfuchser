import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useOutletContext } from 'react-router';
import { businessKey, businessesKey, type Role } from '@/business/business';
import { del, get, post, put, retryIfNoAnswer } from '@/lib/api';

export type Access = { role: Role; departmentIds: string[] };

export type Member = Access & { userId: string; name: string; email: string };

export type Invitation = Access & {
  id: string;
  email: string;
  expiresAt: string;
};

export type Department = { id: string; name: string; isArchived: boolean };

type Team = {
  members: Member[];
  invitations: Invitation[];
  departments: Department[];
};

export type CurrentTeam = Team & { businessId: string };

/** The team whose pages are open. TeamArea has loaded it already. */
export const useCurrentTeam = () => useOutletContext<CurrentTeam>();

/** Owners see every department without being a member of it. */
export const canSee = ({ role, departmentIds }: Access, departmentId: string) =>
  role === 'owner' || departmentIds.includes(departmentId);

const teamPath = (businessId: string) => `/businesses/${businessId}/team`;

export const useTeam = (businessId: string) =>
  useQuery({
    queryKey: [...businessKey(businessId), 'team'],
    queryFn: async () => (await get(teamPath(businessId))) as Team,
    retry: retryIfNoAnswer,
  });

// Every change to the team loads the team and the own role again.
const useTeamChange = <Input, Result>(
  businessId: string,
  change: (path: string, input: Input) => Promise<Result>,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Input) => change(teamPath(businessId), input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: businessKey(businessId) }),
  });
};

export const useInvite = (businessId: string) =>
  useTeamChange(
    businessId,
    async (path, input: Access & { email: string }) =>
      (await post(`${path}/invitations`, input)) as { token: string },
  );

export const useWithdrawInvitation = (businessId: string) =>
  useTeamChange(businessId, (path, id: string) =>
    del(`${path}/invitations/${id}`),
  );

export const useChangeMember = (businessId: string, userId: string) =>
  useTeamChange(businessId, (path, access: Access) =>
    put(`${path}/members/${userId}`, access),
  );

export const useRemoveMember = (businessId: string) =>
  useTeamChange(businessId, (path, userId: string) =>
    del(`${path}/members/${userId}`),
  );

export const useAddDepartment = (businessId: string) =>
  useTeamChange(businessId, (path, name: string) =>
    post(`${path}/departments`, { name }),
  );

export const useChangeDepartment = (businessId: string) =>
  useTeamChange(businessId, (path, { id, ...change }: Department) =>
    put(`${path}/departments/${id}`, change),
  );

export const useLeave = (businessId: string, userId: string) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: () => del(`${teamPath(businessId)}/members/${userId}`),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: businessesKey });
      void navigate('/app');
    },
  });
};

export const useInvitation = (token: string) =>
  useQuery({
    queryKey: ['invitation', token],
    queryFn: async () =>
      (await post('/invitations/preview', { token })) as {
        businessName: string;
        email: string;
        role: Role;
      },
    retry: retryIfNoAnswer,
  });

export const useAcceptInvitation = (token: string) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async () =>
      (await post('/invitations/accept', { token })) as { businessId: string },
    onSuccess: ({ businessId }) => {
      queryClient.removeQueries({ queryKey: businessesKey });
      void navigate(`/app/${businessId}`);
    },
  });
};
