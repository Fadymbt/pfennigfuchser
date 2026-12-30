import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, get, post } from '@/lib/api';

export type User = {
  id: string;
  email: string;
  name: string;
  locale: 'de' | 'en';
};

const userKey = ['user'];

const fetchUser = async (): Promise<User | null> => {
  try {
    return (await get('/auth/me')) as User;
  } catch (error) {
    // Not being logged in is a normal answer here, not a failure.
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
};

export const useUser = () =>
  useQuery({ queryKey: userKey, queryFn: fetchUser, staleTime: 60_000 });

const useEnter = <Input extends object>(path: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: Input) => (await post(path, input)) as User,
    onSuccess: (user) => queryClient.setQueryData(userKey, user),
  });
};

export const useLogin = () =>
  useEnter<{ email: string; password: string }>('/auth/login');

export const useSignUp = () =>
  useEnter<{ name: string; email: string; password: string }>('/auth/sign-up');

export const useLogout = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => post('/auth/logout'),
    onSuccess: () => {
      queryClient.setQueryData(userKey, null);
      // Removes everything else, so the next user never sees data of this one.
      queryClient.removeQueries({
        predicate: ({ queryKey }) => queryKey[0] !== userKey[0],
      });
    },
  });
};
