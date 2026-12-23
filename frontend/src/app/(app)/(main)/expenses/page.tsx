'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Hero } from '@/components/layout/Hero';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { LoadError } from '@/components/ui/load-error';
import { FitMoney, Money } from '@/components/ui/money';
import { Skeleton } from '@/components/ui/skeleton';
import { useMyBusiness } from '@/features/business/hooks/useMyBusiness';
import { useDashboardStats } from '@/features/dashboard/hooks/useDashboardStats';
import { EXPENSE_LABEL, ExpenseCategory, ExpenseInput, listExpensesRequest, removeExpenseRequest } from '@/features/profit/api/expensesApi';
import { ExpenseForm } from '@/features/profit/components/ExpenseForm';
import { useResultChanges } from '@/features/profit/hooks/useResultChanges';
import { addExpense } from '@/features/profit/offline/resultSync';
import { buildResult } from '@/features/profit/utils/result';
import { syncAllPending } from '@/features/receipts/offline/syncEngine';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { formatMinor } from '@/lib/utils/money';

interface Row {
  id: string;
  serverId?: string; // Missing until it has synced
  category: ExpenseCategory;
  note?: string;
  amountMinor: number;
  at: string;
}

function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' });
}

function Expenses() {
  const startsOpen = useSearchParams().get('add') === '1';
  const { data: business } = useMyBusiness();
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(startsOpen);
  const [removing, setRemoving] = useState<Row | null>(null);
  const [page, setPage] = useState(1);
  const changes = useResultChanges(business?._id);
  const { data: stats } = useDashboardStats(business?._id);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['expenses', business?._id, page],
    queryFn: () => listExpensesRequest(business!._id, page),
    enabled: !!business,
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => removeExpenseRequest(business!._id, id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['expenses', business!._id] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard', business!._id] }),
      ]);
      toast.success('Expense removed.');
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });

  if (!business) return null;

  async function handleAdd(input: ExpenseInput) {
    await addExpense(business!._id, input);
    setIsAdding(false);
    toast.success('Expense saved.');
    void syncAllPending(business!);
  }

  const known = new Set((data?.expenses ?? []).map((expense) => expense.clientExpenseId));
  const rows: Row[] = [
    ...(page === 1 ? changes : []).filter((change) => change.kind === 'expense' && !change.syncedAt && !known.has(change.id))
      .map((change) => ({ id: change.id, category: change.category!, note: change.note, amountMinor: change.expensesMinor, at: change.at })),
    ...(data?.expenses ?? []).map((expense) => ({
      id: expense.clientExpenseId, serverId: expense._id, category: expense.category, note: expense.note, amountMinor: expense.amountMinor, at: expense.clientCreatedAt,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div className="mx-auto max-w-lg">
      <Hero>
        <Link href="/dashboard" aria-label="Back to home" className="-mt-2 -ml-3 flex h-12 w-12 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white">
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <h1 className="mt-1 text-[1.625rem] leading-8 font-bold">Expenses</h1>
        <p className="label-caps mt-4">Spent this month</p>
        <FitMoney minor={buildResult(stats, changes, 'month').expensesMinor} currency={business.currency} maxRem={2.5} />
      </Hero>

      <Card elevation="lift" className="relative mx-5 -mt-14 p-4">
        {isAdding ? <ExpenseForm onSubmit={handleAdd} onCancel={() => setIsAdding(false)} />
          : <Button className="w-full" onClick={() => setIsAdding(true)}><Plus className="h-5 w-5" />Add expense</Button>}
      </Card>

      <section className="px-5 pt-6">
        {rows.length > 0 && (
          <Card className="px-4">
            <ul>
              {rows.map((row) => (
                <li key={row.id} className="border-b border-border py-3 last:border-0">
                  <div className="flex items-center justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block font-semibold">{EXPENSE_LABEL[row.category]}</span>
                      <span className="block text-sm text-muted-foreground wrap-anywhere">{formatDay(row.at)}{row.note && ` · ${row.note}`}</span>
                      {!row.serverId && <span className="block text-sm font-medium text-warning"><span aria-hidden="true">● </span>Waiting to sync</span>}
                    </span>
                    <Money minor={row.amountMinor} currency={business.currency} />
                  </div>
                  {row.serverId && (
                    <Button variant="destructive" className="-mb-2 -ml-3 px-3 text-sm" disabled={removeMutation.isPending} onClick={() => setRemoving(row)}>Remove</Button>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}
        {isLoading ? <Skeleton className="h-56 rounded-2xl" />
          : isError && !data ? <div className="mt-3"><LoadError message="We couldn't load your expenses." onRetry={() => void refetch()} /></div>
          : rows.length === 0 && <Card className="p-6 text-center text-muted-foreground">Money you spend on the business will show here, like transport, fuel and data.</Card>}
        {data && data.total > data.limit && (
          <div className="mt-5 flex items-center justify-between gap-3">
            <Button variant="outline" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <span className="text-sm text-muted-foreground">Page {page} of {Math.ceil(data.total / data.limit)}</span>
            <Button variant="outline" disabled={page * data.limit >= data.total} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => { if (!open) setRemoving(null); }}
        title="Remove this expense?"
        description={`${formatMinor(removing?.amountMinor ?? 0, business.currency)} will no longer be taken out of your profit.`}
        confirmLabel="Remove expense"
        cancelLabel="Keep expense"
        destructive
        onConfirm={() => { if (removing?.serverId) removeMutation.mutate(removing.serverId); setRemoving(null); }}
      />
    </div>
  );
}

export default function ExpensesPage() {
  return (
    <Suspense fallback={null}>
      <Expenses />
    </Suspense>
  );
}
