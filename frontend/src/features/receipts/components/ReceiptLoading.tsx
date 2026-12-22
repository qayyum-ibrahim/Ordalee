import { Skeleton } from '@/components/ui/skeleton';
import { LoadError } from '@/components/ui/load-error';

export function ReceiptLoading() {
  return (
    <div className="mx-auto max-w-lg">
      <Skeleton className="h-64 rounded-b-3xl md:rounded-3xl" />
      <div className="relative mx-5 -mt-14 h-72 rounded-t-2xl bg-card" />
    </div>
  );
}

export function ReceiptLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-lg p-5 pt-16">
      <LoadError message="We couldn't load this receipt." onRetry={onRetry} />
    </div>
  );
}
