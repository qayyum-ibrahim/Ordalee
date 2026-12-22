'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, MessageCircle, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Hero } from '@/components/layout/Hero';
import { Button, buttonStyle } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { LoadError } from '@/components/ui/load-error';
import { FitMoney, Money } from '@/components/ui/money';
import { Skeleton } from '@/components/ui/skeleton';
import { Business } from '@/features/business/api/businessApi';
import { useMyBusiness } from '@/features/business/hooks/useMyBusiness';
import { cancelPaymentRequest, getCustomerRequest, Payment, updateCustomerRequest } from '@/features/customers/api/customersApi';
import { CustomerForm } from '@/features/customers/components/CustomerForm';
import { PaymentForm } from '@/features/customers/components/PaymentForm';
import { useCustomers } from '@/features/customers/hooks/useCustomers';
import { addPayment, refreshReceipts } from '@/features/customers/offline/creditSync';
import { Customer, customerLink, findCustomer } from '@/features/customers/utils/customers';
import { reminderLink } from '@/features/customers/utils/reminder';
import { PaymentMethod } from '@/features/receipts/api/receiptsApi';
import { ReceiptLoading } from '@/features/receipts/components/ReceiptLoading';
import { syncAllPending } from '@/features/receipts/offline/syncEngine';
import { PAYMENT_LABEL } from '@/features/receipts/utils/paymentMethods';
import { deviceReceiptLink, receiptLink } from '@/features/receipts/utils/receiptLinks';
import { CreditChange } from '@/lib/offline/db';
import { cn } from '@/lib/utils';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { formatMinor } from '@/lib/utils/money';
import { formatPhone } from '@/lib/utils/phone';

interface HistoryRow {
  id: string;
  date: string;
  title: string;
  detail: string;
  amountMinor: number; // Above 0 adds to the debt
  isOff?: boolean; // Voided or cancelled: no longer counts
  isWaiting?: boolean;
  href?: string;
  payment?: Payment;
}

function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' });
}

function CustomerAccount({ customer, changes, business }: { customer: Customer; changes: CreditChange[]; business: Business }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState<'payment' | 'edit' | null>(null);
  const [cancelling, setCancelling] = useState<Payment | null>(null);
  const { currency } = business;

  const { data, isError, isLoading, refetch } = useQuery({
    queryKey: ['customer', business._id, customer.id],
    queryFn: () => getCustomerRequest(business._id, customer.id!),
    enabled: !!customer.id,
  });

  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['customers', business._id] }),
    queryClient.invalidateQueries({ queryKey: ['customer', business._id] }),
  ]);
  const cancelMutation = useMutation({
    mutationFn: (paymentId: string) => cancelPaymentRequest(business._id, paymentId),
    onSuccess: async () => { refreshReceipts(business._id); await refresh(); toast.success('Payment cancelled.'); },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  const editMutation = useMutation({
    mutationFn: (input: { name: string; phone: string }) => updateCustomerRequest(business._id, customer.id!, input),
    onSuccess: async () => {
      router.replace(customerLink(customer));
      await refresh();
      setOpen(null);
      toast.success('Customer saved.');
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });

  async function savePayment(amountMinor: number, method: PaymentMethod) {
    await addPayment(business._id, customer, amountMinor, method);
    setOpen(null);
    toast.success('Payment saved.');
    void syncAllPending(business);
  }

  const known = new Set([...(data?.receipts ?? []).map((r) => r.clientReceiptId), ...(data?.payments ?? []).map((p) => p.clientPaymentId)]);
  const history: HistoryRow[] = [
    ...changes.filter((change) => !known.has(change.id)).map((change): HistoryRow => ({
      id: change.id, date: change.clientCreatedAt, title: change.kind === 'credit' ? 'Sale on credit' : 'Payment',
      detail: change.kind === 'credit' ? '' : PAYMENT_LABEL[change.method], isWaiting: !change.syncedAt,
      amountMinor: change.kind === 'credit' ? change.amountMinor : -change.amountMinor,
      href: change.kind === 'credit' ? deviceReceiptLink(change.id) : undefined,
    })),
    ...(data?.receipts ?? []).map((receipt): HistoryRow => ({
      id: receipt._id, date: receipt.clientCreatedAt, title: receipt.receiptNumber, isOff: receipt.status === 'void', href: receiptLink(receipt._id),
      detail: receipt.status === 'void' ? 'Voided' : receipt.owedMinor ? `${formatMinor(receipt.owedMinor, currency)} left` : 'Cleared',
      amountMinor: receipt.creditMinor ?? 0,
    })),
    ...(data?.payments ?? []).map((payment): HistoryRow => ({
      id: payment._id, date: payment.clientCreatedAt, title: 'Payment', isOff: !!payment.cancelledAt, payment,
      detail: payment.cancelledAt ? 'Cancelled' : PAYMENT_LABEL[payment.method], amountMinor: -payment.amountMinor,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="mx-auto max-w-lg">
      <Hero className="pb-24">
        <Link href="/customers" aria-label="Back to customers" className="-mt-2 -ml-3 flex h-12 w-12 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white">
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <h1 className="mt-1 text-[1.625rem] leading-8 font-bold wrap-anywhere">{customer.name}</h1>
        {customer.phone && <p className="text-sm">{formatPhone(customer.phone)}</p>}
        <p className="label-caps mt-4">{customer.owedMinor < 0 ? 'Paid in advance' : 'Owes you'}</p>
        <FitMoney minor={Math.abs(customer.owedMinor)} currency={currency} maxRem={2.5} />
      </Hero>

      <Card elevation="lift" className="relative mx-5 -mt-14 p-4">
        {open === 'payment' ? (
          <PaymentForm owedMinor={customer.owedMinor} currency={currency} onSubmit={savePayment} onCancel={() => setOpen(null)} />
        ) : open === 'edit' ? (
          <CustomerForm customer={customer} isPending={editMutation.isPending} onSubmit={(input) => editMutation.mutate(input)} onCancel={() => setOpen(null)} />
        ) : (
          <div className="space-y-2.5">
            {customer.owedMinor > 0 ? (
              <>
                <Button className="w-full" onClick={() => setOpen('payment')}><Wallet className="h-5 w-5" />Record payment</Button>
                <a href={reminderLink(customer, business)} target="_blank" rel="noopener noreferrer" className={buttonStyle({ variant: 'outline', className: 'w-full' })}>
                  <MessageCircle className="h-5 w-5" />Remind on WhatsApp
                </a>
              </>
            ) : <p className="py-1 text-center text-muted-foreground">{customer.owedMinor < 0 ? 'This will be used on their next credit.' : 'All cleared.'}</p>}
            {customer.id && <Button variant="ghost" className="w-full text-primary" onClick={() => setOpen('edit')}>Edit name or phone</Button>}
          </div>
        )}
      </Card>

      <section className="px-5 pt-6">
        <h2 className="label-caps mb-2 text-muted-foreground">History</h2>
        {history.length > 0 && (
          <Card className="px-4">
            <ul>
              {history.map((row) => {
                const text = (
                  <span className="min-w-0">
                    <span className={cn('block truncate font-semibold', row.isOff && 'text-muted-foreground')}>{row.title}</span>
                    <span className="block text-sm text-muted-foreground">
                      {formatDay(row.date)}{row.detail && ` · ${row.detail}`}
                      {row.isWaiting && <span className="block font-medium text-warning"><span aria-hidden="true">● </span>Waiting to sync</span>}
                    </span>
                  </span>
                );
                const amount = (
                  <span className={cn('shrink-0', row.isOff ? 'text-muted-foreground line-through' : row.amountMinor < 0 && 'text-success')}>
                    {row.amountMinor < 0 ? '−' : '+'}<Money minor={Math.abs(row.amountMinor)} currency={currency} />
                  </span>
                );
                return (
                  <li key={row.id} className="border-b border-border last:border-0">
                    {row.href ? (
                      <Link href={row.href} className="-mx-4 flex items-center justify-between gap-3 rounded-xl px-4 py-3 outline-none hover:bg-panel focus-visible:ring-2 focus-visible:ring-ring">{text}{amount}</Link>
                    ) : (
                      <div className="py-3">
                        <div className="flex items-center justify-between gap-3">{text}{amount}</div>
                        {row.payment && !row.isOff && (
                          <Button variant="destructive" className="-mb-2 -ml-3 px-3 text-sm" disabled={cancelMutation.isPending} onClick={() => setCancelling(row.payment!)}>Cancel payment</Button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
        {isLoading && <Skeleton className="h-40 rounded-2xl" />}
        {isError && !data && <div className="mt-3"><LoadError message="We couldn't load the full history." onRetry={() => void refetch()} /></div>}
      </section>

      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(isOpen) => { if (!isOpen) setCancelling(null); }}
        title="Cancel this payment?"
        description={`${formatMinor(cancelling?.amountMinor ?? 0, currency)} will be added back to what ${customer.name} owes. The payment stays in the history as cancelled.`}
        confirmLabel="Cancel payment"
        cancelLabel="Keep payment"
        destructive
        onConfirm={() => { if (cancelling) cancelMutation.mutate(cancelling._id); setCancelling(null); }}
      />
    </div>
  );
}

function CustomerView() {
  const wanted = useSearchParams().get('c');
  const { data: business } = useMyBusiness();
  const { customers, changes, isLoading, isError, refetch } = useCustomers(business?._id);
  const customer = customers.find((item) => item.id === wanted || item.key === wanted);

  if (!business) return <ReceiptLoading />;
  if (!customer) {
    if (isLoading) return <ReceiptLoading />;
    return (
      <div className="mx-auto max-w-lg p-5 pt-16">
        {isError ? <LoadError message="We couldn't load this customer." onRetry={() => void refetch()} /> : (
          <Card className="p-6 text-center">
            <p>We couldn&apos;t find this customer.</p>
            <Link href="/customers" className={buttonStyle({ variant: 'outline', className: 'mt-4 w-full' })}>See all customers</Link>
          </Card>
        )}
      </div>
    );
  }
  const own = changes.filter((change) =>
    findCustomer(customers, { id: change.customerId, name: change.customerName, phone: change.customerPhone }) === customer);
  return <CustomerAccount customer={customer} changes={own} business={business} />;
}

export default function CustomerViewPage() {
  return (
    <Suspense fallback={<ReceiptLoading />}>
      <CustomerView />
    </Suspense>
  );
}
