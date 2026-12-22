'use client';

import { Suspense, useState, FormEvent } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { resetPasswordRequest } from '@/features/auth/api/authApi';
import { AuthShell } from '@/components/layout/AuthShell';
import { Label } from '@/components/ui/label';
import { Button, buttonStyle } from '@/components/ui/button';
import { getSupportWhatsAppLink } from '@/lib/constants/support';
import { PasswordInput } from '@/components/ui/password-input';
import { getApiErrorCode, getApiErrorMessage } from '@/lib/utils/apiError';

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');
  const [newPassword, setNewPassword] = useState('');

  const mutation = useMutation({
    mutationFn: () => resetPasswordRequest(token!, newPassword),
    onSuccess: () => setTimeout(() => router.push('/login'), 1500),
  });
  
const errorCode = getApiErrorCode(mutation.error);
const isInvalidToken = errorCode === 'INVALID_TOKEN';

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (token) mutation.mutate();
  }

  if (!token) {
    return (
      <div className="text-center">
        <p className="text-muted-foreground">This reset link is missing its token.</p>
        <Link href="/forgot-password" className={buttonStyle({ variant: 'outline', className: 'mt-4 w-full' })}>Request reset link</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-5 text-[1.375rem] leading-7 font-semibold">Choose a new password</h1>
      {mutation.isSuccess ? (
        <p className="rounded-xl bg-success-soft p-3 text-success">Password updated. Redirecting to login…</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="newPassword">New password</Label>
            <PasswordInput id="newPassword" placeholder="Minimum 8 characters" value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)} required />
          </div>
    {mutation.isError && (
  <p className="text-sm text-destructive">
    {isInvalidToken ? (
      <>This link is invalid or has expired.{' '}
        <a href={getSupportWhatsAppLink("Hi, my Ordalee password reset link isn't working.")}
          target="_blank" rel="noopener noreferrer" className="underline">Get help on WhatsApp</a>
      </>
    ) : getApiErrorMessage(mutation.error)}
  </p>
)}
          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? 'Updating…' : 'Update password'}
          </Button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <Suspense>
        <ResetPasswordContent />
      </Suspense>
    </AuthShell>
  );
}