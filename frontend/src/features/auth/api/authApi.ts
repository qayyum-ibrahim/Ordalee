import { apiClient } from '@/lib/services/apiClient';

interface AccessTokenResponse {
  data: { accessToken: string };
}

export interface CurrentUser {
  userId: string;
  phone?: string;
  email?: string;
  emailVerified: boolean;
}

export async function getCurrentUserRequest(): Promise<CurrentUser> {
  const { data } = await apiClient.get<{ data: CurrentUser }>('/auth/me');
  return data.data;
}

export async function loginRequest(identifier: string, password: string) {
  const { data } = await apiClient.post<AccessTokenResponse>('/auth/login', { identifier, password });
  return data.data;
}

export async function registerRequest(phone: string, password: string) {
  const { data } = await apiClient.post<AccessTokenResponse>('/auth/register', { phone, password });
  return data.data;
}

export async function refreshRequest() {
  const { data } = await apiClient.post<AccessTokenResponse>('/auth/refresh');
  return data.data;
}

export async function logoutRequest() {
  await apiClient.post('/auth/logout');
}

export async function verifyEmailRequest(token: string) {
  const { data } = await apiClient.post('/auth/verify-email', { token });
  return data;
}
export async function resendVerificationRequest(email: string) {
  const { data } = await apiClient.post('/auth/resend-verification', { email });
  return data;
}
export async function forgotPasswordRequest(identifier: string) {
  const { data } = await apiClient.post('/auth/forgot-password', { identifier });
  return data;
}
export async function resetPasswordRequest(token: string, newPassword: string) {
  const { data } = await apiClient.post('/auth/reset-password', { token, newPassword });
  return data;
}
export async function updatePhoneRequest(phone: string, password: string) {
  const { data } = await apiClient.patch<{ data: { phone: string } }>('/auth/phone', { phone, password });
  return data.data;
}
