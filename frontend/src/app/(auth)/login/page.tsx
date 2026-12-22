'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { loginRequest } from '@/features/auth/api/authApi';
import { useAuthStore } from '@/features/auth/store/authStore';
import { AuthShell } from '@/components/layout/AuthShell';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { getApiErrorCode, getApiErrorMessage } from '@/lib/utils/apiError';
import { GuestGuard } from '@/features/auth/components/GuestGuard';

export default function LoginPage() {
  const router = useRouter();
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const mutation = useMutation({
    mutationFn: () => loginRequest(identifier, password),
    onSuccess: (data) => { setAccessToken(data.accessToken); router.push('/dashboard'); },
  });

  const isNetworkError = mutation.isError && !(mutation.error as AxiosError).response;
  const errorCode = getApiErrorCode(mutation.error);
  const isUnverified = errorCode === 'EMAIL_NOT_VERIFIED';
  const errorMessage = !mutation.isError || isUnverified ? ''
    : isNetworkError || errorCode === 'RATE_LIMITED' ? getApiErrorMessage(mutation.error)
    : 'Incorrect phone number, email or password.';

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    mutation.mutate();
  }

  return (
  <GuestGuard>
      <AuthShell
        tagline="Welcome back."
        footer={<>Don&apos;t have an account?{' '}<Link href="/register" className="font-semibold text-primary underline underline-offset-2">Create one</Link></>}
      >
        <h1 className="mb-5 text-[1.375rem] leading-7 font-semibold">Log in</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="identifier">Phone number or email</Label>
            <Input id="identifier" autoComplete="username" autoCapitalize="none" placeholder="0803 123 4567" value={identifier}
              onChange={(e) => setIdentifier(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link href="/forgot-password" className="-my-3 py-3 text-sm font-semibold text-primary">Forgot password?</Link>
            </div>
            <PasswordInput id="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}
          {isUnverified && (
            <p role="alert" className="text-sm text-destructive">
              Please verify your email first.{' '}
              <Link href={`/check-email?email=${encodeURIComponent(identifier.trim())}`} className="font-semibold underline">Resend the link</Link>
            </p>
          )}
          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? 'Logging in…' : 'Log in'}
          </Button>
        </form>
      </AuthShell>
  </GuestGuard>
  );
}