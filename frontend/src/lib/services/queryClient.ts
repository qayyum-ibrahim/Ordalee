import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    // 'always': with no internet, still ask. The service worker answers with
    // the last copy it has, and if there is none the screen can say so
    // instead of waiting forever.
    queries: { retry: 1, refetchOnWindowFocus: false, networkMode: 'always', refetchOnReconnect: true },
    mutations: { networkMode: 'always' },
  },
});