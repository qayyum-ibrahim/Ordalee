import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Money } from '@/components/ui/money';
import { cn } from '@/lib/utils';
import { PeriodResult, Verdict } from '../utils/result';

const ROW = 'flex min-h-11 items-center justify-between gap-3';
const LINK = 'rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring';

// How the profit was worked out, line by line.
export function ResultBreakdown({ result, verdict, currency }: { result: PeriodResult; verdict: Verdict; currency: string }) {
  const { salesMinor, taxMinor, costMinor, expensesMinor, itemCount, missingCostCount } = result;
  const isCostUnknown = itemCount > 0 && missingCostCount === itemCount;
  return (
    <div>
      <div className={ROW}><span>Sales</span><Money minor={salesMinor} currency={currency} /></div>
      {taxMinor > 0 && <div className={ROW}><span>Tax collected</span><span>−<Money minor={taxMinor} currency={currency} /></span></div>}
      <div className={ROW}>
        <span>Cost of goods</span>
        {isCostUnknown ? <span className="text-muted-foreground">Not known</span> : <span>−<Money minor={costMinor} currency={currency} /></span>}
      </div>
      <Link href="/expenses" className={cn(ROW, LINK, '-mx-2 px-2 hover:bg-panel')}>
        <span className="flex items-center gap-1">Expenses<ChevronRight className="h-4 w-4 text-muted-foreground" /></span>
        <span>−<Money minor={expensesMinor} currency={currency} /></span>
      </Link>
      {['profit', 'loss', 'even'].includes(verdict.kind) && (
        <div className={cn(ROW, 'mt-1 border-t border-border pt-1 text-lg font-semibold',
          verdict.kind === 'loss' ? 'text-destructive' : missingCostCount > 0 ? 'text-warning' : 'text-success')}>
          <span>{verdict.label}</span><Money minor={verdict.minor} currency={currency} />
        </div>
      )}
      {missingCostCount > 0 && (
        <Link href="/receipts?missing=1" className={cn(LINK, 'mt-2 flex items-center justify-between gap-2 rounded-xl bg-warning-soft px-3 py-2.5 text-sm text-warning')}>
          <span>
            <span className="block font-semibold">Cost missing on {missingCostCount} item{missingCostCount === 1 ? '' : 's'}</span>
            {verdict.kind === 'unknown' ? 'Add what they cost you to see your profit.' : 'Add what they cost you to see the exact result.'}
          </span>
          <ChevronRight className="h-5 w-5 shrink-0" />
        </Link>
      )}
    </div>
  );
}
