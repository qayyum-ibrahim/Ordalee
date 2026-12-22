'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { updateBusinessRequest, BusinessInput } from '@/features/business/api/businessApi';
import { logoutRequest } from '@/features/auth/api/authApi';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useMyBusiness } from '@/features/business/hooks/useMyBusiness';
import { BusinessForm } from '@/features/business/components/BusinessForm';
import { BusinessLogo } from '@/features/business/components/BusinessLogo';
import { LogoUpload } from '@/features/business/components/LogoUpload';
import { InstallButton } from '@/features/install/InstallButton';
import { LoginPhoneCard } from '@/features/auth/components/LoginPhoneCard';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { syncAllPending, countUnsyncedReceipts } from '@/features/receipts/offline/syncEngine';
import { forgetLocalSession } from '@/lib/offline/localSession';
import { getApiErrorMessage } from '@/lib/utils/apiError';

export default function SettingsPage() {
  const router = useRouter();
  const { data: business } = useMyBusiness();
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const [isEditing, setIsEditing] = useState(false);
  const [pendingLogoutCount, setPendingLogoutCount] = useState<number | null>(null);

  const updateMutation = useMutation({
    mutationFn: (input: Partial<BusinessInput>) => updateBusinessRequest(business!._id, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(['business', 'me'], updated);
      setIsEditing(false);
      toast.success('Business details saved.');
    },
  });

  const logoMutation = useMutation({
    mutationFn: (logoUrl: string) => updateBusinessRequest(business!._id, { logoUrl }),
    onSuccess: (updated) => { queryClient.setQueryData(['business', 'me'], updated); toast.success('Logo saved.'); },
    onError: () => toast.error('Logo uploaded, but saving it failed. Try again.'),
  });

  const logoutMutation = useMutation({
    mutationFn: logoutRequest,
    onSuccess: async () => { await forgetLocalSession(); clearAuth(); queryClient.clear(); router.push('/login'); },
    onError: () => toast.error("Couldn't log out — check your connection and try again."),
  });

  async function handleLogoutClick() {
    if (!business) return;
    if (navigator.onLine) await syncAllPending(business);
    const unsyncedCount = await countUnsyncedReceipts(business._id);
    if (unsyncedCount > 0) setPendingLogoutCount(unsyncedCount);
    else logoutMutation.mutate();
  }

  if (!business) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-5 pt-6 md:px-0 md:pt-0">
      <h1 className="text-[1.625rem] leading-8 font-bold">Settings</h1>

      <Card className="p-4">
        <div className="flex items-center gap-3.5">
          <BusinessLogo business={business} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold break-words">{business.name}</p>
            <p className="text-sm break-words text-muted-foreground">{business.address || business.phone}</p>
          </div>
          {!isEditing && <Button variant="ghost" className="-mr-2 px-3 text-primary" onClick={() => setIsEditing(true)}>Edit</Button>}
        </div>
        {isEditing && (
          <div className="mt-4 space-y-5 border-t border-border pt-5">
            <LogoUpload currentLogoUrl={business.logoUrl} onUploaded={(url) => logoMutation.mutate(url)} />
            <BusinessForm initialValues={business} onSubmit={(input) => updateMutation.mutate(input)}
              isPending={updateMutation.isPending} submitLabel="Save changes" />
            {updateMutation.isError && <p role="alert" className="text-sm text-destructive">{getApiErrorMessage(updateMutation.error)}</p>}
            <Button variant="outline" className="w-full" onClick={() => { updateMutation.reset(); setIsEditing(false); }}>Cancel</Button>
          </div>
        )}
      </Card>

      {!isEditing && (
        <section>
          <h2 className="label-caps mb-2 text-muted-foreground">Receipts</h2>
          <Card className="px-4">
            <dl className="divide-y divide-border">
              {[['Currency', business.currency], ['Receipt prefix', business.receiptPrefix], ['Tax', `${business.taxPercentage}%`]].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 py-3.5">
                  <dt className="font-semibold">{label}</dt><dd className="text-muted-foreground">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </section>
      )}

      <section>
        <h2 className="label-caps mb-2 text-muted-foreground">Login</h2>
        <LoginPhoneCard />
      </section>

      <InstallButton className="w-full" />

      <Button variant="outline" className="w-full" disabled={logoutMutation.isPending} onClick={handleLogoutClick}>
        <LogOut className="h-5 w-5" />{logoutMutation.isPending ? 'Logging out…' : 'Log out'}
      </Button>

      <ConfirmDialog
        open={pendingLogoutCount !== null}
        onOpenChange={(open) => { if (!open) setPendingLogoutCount(null); }}
        title="Unsynced receipts on this device"
        description={`You have ${pendingLogoutCount} receipt${pendingLogoutCount === 1 ? '' : 's'} that ${pendingLogoutCount === 1 ? "hasn't" : "haven't"} synced yet. They'll stay saved on this device and sync automatically next time you log in here — nothing is deleted. Log out now?`}
        confirmLabel="Log out anyway"
        cancelLabel="Stay logged in"
        onConfirm={() => { setPendingLogoutCount(null); logoutMutation.mutate(); }}
      />
    </div>
  );
}