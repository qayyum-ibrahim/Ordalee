'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { registerRequest } from '@/features/auth/api/authApi';
import { AuthShell } from '@/components/layout/AuthShell';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { useAuthStore } from '@/features/auth/store/authStore';
import { normalizePhone } from '@/lib/utils/phone';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { GuestGuard } from '@/features/auth/components/GuestGuard';

export default function RegisterPage() {
  const router = useRouter();
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');

  const mutation = useMutation({
    mutationFn: () => registerRequest(phone, password),
    retry: false,
    onSuccess: (data) => { setAccessToken(data.accessToken); router.push('/dashboard'); },
  });


  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!normalizePhone(phone)) return setFormError('Enter a valid phone number, like 0803 123 4567.');
    if (password.length < 8) return setFormError('Password must be at least 8 characters.');
    setFormError('');
    mutation.mutate();
  }

  return (
    <GuestGuard>
      <AuthShell
        tagline="Make a receipt in seconds and send it on WhatsApp."
        footer={<>Already have an account?{' '}<Link href="/login" className="font-semibold text-primary underline underline-offset-2">Log in</Link></>}
      >
        <h1 className="mb-5 text-[1.375rem] leading-7 font-semibold">Create your account</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone number</Label>
            <Input id="phone" type="tel" autoComplete="tel" placeholder="0803 123 4567" value={phone}
              onChange={(e) => setPhone(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <PasswordInput id="password" autoComplete="new-password" placeholder="Minimum 8 characters" value={password}
              onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {(formError || mutation.isError) && (
            <p role="alert" className="text-sm text-destructive">{formError || getApiErrorMessage(mutation.error)}</p>
          )}

          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? 'Creating account…' : 'Create account'}
          </Button>
        </form>
      </AuthShell>
    </GuestGuard>
  );
}