import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { forgetLocalSession } from '@/lib/offline/localSession';
import { useAuthStore } from '../store/authStore';

// Runs after a successful log in or sign up. Clears what the last account
// left on this device first.
export function useStartSession() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setAccessToken = useAuthStore((state) => state.setAccessToken);

  return async (accessToken: string) => {
    await forgetLocalSession();
    queryClient.clear();
    setAccessToken(accessToken);
    router.push('/dashboard');
  };
}
