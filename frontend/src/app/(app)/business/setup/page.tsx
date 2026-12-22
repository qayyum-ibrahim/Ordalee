'use client';

import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AuthShell } from '@/components/layout/AuthShell';
import { Skeleton } from '@/components/ui/skeleton';
import { createBusinessRequest } from '@/features/business/api/businessApi';
import { BusinessForm } from '@/features/business/components/BusinessForm';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';
import { formatPhone } from '@/lib/utils/phone';
import { getApiErrorMessage } from '@/lib/utils/apiError';

export default function BusinessSetupPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: currentUser, isLoading } = useCurrentUser();

  const mutation = useMutation({
    mutationFn: createBusinessRequest,
    onSuccess: (business) => {
      queryClient.setQueryData(['business', 'me'], business);
      router.push('/dashboard');
    },
  });

  return (
    <AuthShell tagline="Tell us about your business. This shows on your receipts.">
      <h1 className="mb-5 text-[1.375rem] leading-7 font-semibold">Set up your business</h1>
      {/* The form reads its starting values once, so wait for the account. */}
      {isLoading ? <Skeleton className="h-96 rounded-xl" /> : (
        <BusinessForm defaultEmail={currentUser?.email} defaultPhone={currentUser?.phone && formatPhone(currentUser.phone)}
          onSubmit={(input) => mutation.mutate(input)} isPending={mutation.isPending} submitLabel="Create business" />
      )}
      {mutation.isError && <p role="alert" className="mt-4 text-sm text-destructive">{getApiErrorMessage(mutation.error)}</p>}
    </AuthShell>
  );
}
