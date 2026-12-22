'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, XCircle } from 'lucide-react';
import { verifyEmailRequest } from '@/features/auth/api/authApi';
import { AuthShell } from '@/components/layout/AuthShell';
import { buttonStyle } from '@/components/ui/button';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'checking' | 'success' | 'error'>('checking');

  useEffect(() => {
    if (!token) { setStatus('error'); return; }
    verifyEmailRequest(token).then(() => setStatus('success')).catch(() => setStatus('error'));
  }, [token]);

  return (
    <div className="text-center">
      {status === 'checking' && <p className="text-muted-foreground">Verifying…</p>}
      {status === 'success' && (
        <>
          <div className="animate-pop-in mb-4 flex justify-center"><CheckCircle2 className="h-12 w-12 text-success" /></div>
          <h1 className="text-[1.375rem] leading-7 font-semibold">Email verified</h1>
          <p className="mt-2 text-muted-foreground">Your account is active. You can log in now.</p>
          <Link href="/login" className={buttonStyle({ className: 'mt-6 w-full' })}>Go to login</Link>
        </>
      )}
      {status === 'error' && (
        <>
          <div className="mb-4 flex justify-center"><XCircle className="h-12 w-12 text-destructive" /></div>
          <h1 className="text-[1.375rem] leading-7 font-semibold">Link invalid or expired</h1>
          <p className="mt-2 text-muted-foreground">Request a new one from the check-email screen.</p>
          <Link href="/login" className={buttonStyle({ variant: 'outline', className: 'mt-6 w-full' })}>Back to login</Link>
        </>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <AuthShell>
      <Suspense>
        <VerifyEmailContent />
      </Suspense>
    </AuthShell>
  );
}