'use client';

import Link from 'next/link';
import { GuestGuard } from '@/features/auth/components/GuestGuard';
import { AuthShell } from '@/components/layout/AuthShell';
import { InstallButton } from '@/features/install/InstallButton';
import { buttonStyle } from '@/components/ui/button';

export default function LandingPage() {
  return (
    <GuestGuard>
      <AuthShell tagline="Make a receipt in seconds and send it on WhatsApp.">
        <h1 className="mb-2 text-[1.375rem] leading-7 font-semibold">Receipts and sales in one place</h1>
        <p className="mb-6 text-muted-foreground">Create receipts, see what you sold today, and keep working without internet.</p>
        <Link href="/register" className={buttonStyle({ className: 'w-full' })}>Create account</Link>
        <Link href="/login" className={buttonStyle({ variant: 'outline', className: 'mt-2.5 w-full' })}>Log in</Link>
        <InstallButton variant="ghost" className="mt-2.5 w-full text-primary" />
      </AuthShell>
    </GuestGuard>
  );
}
