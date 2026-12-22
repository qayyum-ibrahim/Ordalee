import { useQuery } from '@tanstack/react-query';
import { getLocalBusiness } from '@/lib/offline/localSession';
import { getMyBusinessRequest, Business } from '../api/businessApi';

export function useMyBusiness() {
  return useQuery<Business | null>({
    queryKey: ['business', 'me'],
    queryFn: getMyBusinessRequest,
    // Start from the copy on this device, and still ask the server.
    initialData: () => getLocalBusiness() ?? undefined,
    initialDataUpdatedAt: 0,
  });
}
