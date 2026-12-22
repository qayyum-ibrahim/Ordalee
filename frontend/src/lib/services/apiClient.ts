import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/features/auth/store/authStore';
import { forgetLocalSession } from '@/lib/offline/localSession';
import { toast } from 'sonner';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

// Long enough for a sleeping server to wake up, but not forever: a request
// that never ends would leave a receipt stuck on "syncing".
const TIMEOUT_MS = 60 * 1000;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // sends the httpOnly refresh-token cookie automatically
  timeout: TIMEOUT_MS,
});

let refreshPromise: Promise<string> | null = null;

// The server looked at the session and refused it. No internet, or a server
// that is down, does not count: the person is still logged in.
export function isSessionRejected(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

// Shared, so several requests that need a token at once ask only one time.
export function refreshAccessToken(): Promise<string> {
  refreshPromise ??= axios
    .post(`${API_BASE_URL}/auth/refresh`, {}, { withCredentials: true, timeout: TIMEOUT_MS })
    .then((response) => {
      const token = response.data.data.accessToken as string;
      useAuthStore.getState().setAccessToken(token);
      return token;
    })
    .catch(async (error) => {
      if (isSessionRejected(error)) {
        await forgetLocalSession();
        useAuthStore.getState().clearAuth();
      }
      throw error;
    })
    .finally(() => { refreshPromise = null; });
  return refreshPromise;
}

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A 401 from these means a wrong password, not an old token.
const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/logout'];

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (
      error.response?.status !== 401 || !originalRequest || originalRequest._retry ||
      PUBLIC_AUTH_PATHS.includes(originalRequest.url ?? '')
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    try {
      const newToken = await refreshAccessToken();
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
    } catch (refreshError) {
      // Extra guard, cheap insurance against a redirect loop: never
      // force-navigate to a page we're already sitting on.
      if (isSessionRejected(refreshError) && window.location.pathname !== '/login') {
        toast.error('Your session expired. Please log in again.');
        window.location.href = '/login';
      }
      return Promise.reject(refreshError);
    }
    return apiClient(originalRequest);
  }
);
