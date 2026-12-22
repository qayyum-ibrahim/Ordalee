'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { MailCheck } from 'lucide-react';
import { resendVerificationRequest } from '@/features/auth/api/authApi';
import { AuthShell } from '@/components/layout/AuthShell';
import { Button } from '@/components/ui/button';

function CheckEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const [sent, setSent] = useState(false);
  const [resendError, setResendError] = useState(false);
  const mutation = useMutation({
    mutationFn: () => resendVerificationRequest(email),
    onSuccess: () => setSent(true),
    onError: () => setResendError(true),
  });

  return (
    <div className="text-center">
      <div className="mb-4 flex justify-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft">
          <MailCheck className="h-6 w-6 text-primary" />
        </div>
      </div>
      <h1 className="text-[1.375rem] leading-7 font-semibold">Check your email</h1>
      <p className="mt-2 text-muted-foreground">
        We sent a verification link to {email ? <span className="font-medium text-foreground">{email}</span> : 'your email address'}. Click it to activate your account.
      </p>
      <Button variant="outline" className="mt-6 w-full" disabled={!email || mutation.isPending || sent} onClick={() => mutation.mutate()}>
        {sent ? 'Link resent' : mutation.isPending ? 'Resending…' : "Didn't get it? Resend"}
      </Button>
      <p className="mt-4 text-muted-foreground">
        <Link href="/login" className="font-semibold text-primary underline underline-offset-2">Back to login</Link>
      </p>
      {resendError && <p className="mt-2 text-sm text-destructive">Couldn&apos;t resend right now. Try again in a moment.</p>}
    </div>
  );
}

export default function CheckEmailPage() {
  return (
    <AuthShell>
      <Suspense>
        <CheckEmailContent />
      </Suspense>
    </AuthShell>
  );
}