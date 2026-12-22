'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { forgotPasswordRequest } from '@/features/auth/api/authApi';
import { AuthShell } from '@/components/layout/AuthShell';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button, buttonStyle } from '@/components/ui/button';
import { getSupportWhatsAppLink } from '@/lib/constants/support';
import { getApiErrorMessage } from '@/lib/utils/apiError';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const mutation = useMutation({ mutationFn: () => forgotPasswordRequest(identifier) });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    mutation.mutate();
  }

  return (
    <AuthShell footer={<Link href="/login" className="font-semibold text-primary underline underline-offset-2">Back to login</Link>}>
      <h1 className="mb-2 text-[1.375rem] leading-7 font-semibold">Reset your password</h1>
      {mutation.isSuccess ? (
        <p role="status" className="rounded-xl bg-success-soft p-3 text-success">If this account has an email, a reset link is on its way.</p>
      ) : (
        <>
          <p className="mb-5 text-muted-foreground">We send the reset link to the email on your account.</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="identifier">Phone number or email</Label>
              <Input id="identifier" autoComplete="username" autoCapitalize="none" placeholder="0803 123 4567" value={identifier}
                onChange={(e) => setIdentifier(e.target.value)} required />
            </div>
            {mutation.isError && <p role="alert" className="text-sm text-destructive">{getApiErrorMessage(mutation.error)}</p>}
            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? 'Sending…' : 'Send reset link'}
            </Button>
          </form>
        </>
      )}
      <div className="mt-6 border-t border-border pt-5">
        <p className="font-semibold">Signed up with only a phone number?</p>
        <p className="mt-1 mb-4 text-muted-foreground">Message us on WhatsApp from that number and we&apos;ll help you reset it.</p>
        <a href={getSupportWhatsAppLink('Hi, I need help resetting my Ordalee password.')} target="_blank" rel="noopener noreferrer"
          className={buttonStyle({ variant: 'outline', className: 'w-full' })}>
          Message us on WhatsApp
        </a>
      </div>
    </AuthShell>
  );
}
