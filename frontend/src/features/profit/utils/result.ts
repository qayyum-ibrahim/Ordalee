import type { ResultChange } from '@/lib/offline/db';
import type { DashboardStats } from '@/features/dashboard/api/dashboardApi';
import { startOfBusinessDay, startOfBusinessMonth, startOfBusinessWeek } from '@/lib/utils/businessTime';

export type Period = 'today' | 'week' | 'month';

export interface PeriodResult {
  salesMinor: number; // What customers were charged, tax included
  taxMinor: number;
  costMinor: number; // Only of items with a cost
  expensesMinor: number;
  saleCount: number;
  itemCount: number;
  missingCostCount: number; // Items with no cost
}

const START_OF = { today: startOfBusinessDay, week: startOfBusinessWeek, month: startOfBusinessMonth };
const EMPTY: PeriodResult = { salesMinor: 0, taxMinor: 0, costMinor: 0, expensesMinor: 0, saleCount: 0, itemCount: 0, missingCostCount: 0 };

export function isCounted(change: ResultChange, stats: DashboardStats | undefined): boolean {
  if (!stats || !change.syncedAt) return false;
  return !stats.asOf || change.syncedAt <= stats.asOf;
}

// A server from before profit only knows the sales.
function salesOnly(salesMinor: number, saleCount: number): PeriodResult {
  const items = salesMinor > 0 ? Math.max(1, saleCount) : 0;
  return { ...EMPTY, salesMinor, saleCount, itemCount: items, missingCostCount: items };
}

function fromServer(stats: DashboardStats, period: Period, now: Date): PeriodResult {
  // A saved copy from yesterday says nothing about today.
  const takenAt = new Date(stats.asOf ?? stats.savedAt ?? now);
  if (START_OF[period](takenAt).getTime() !== START_OF[period](now).getTime()) return EMPTY;
  if (stats[period]) return stats[period];
  if (period === 'today') return salesOnly(stats.todayRevenueMinor, stats.todayReceiptCount);
  return salesOnly(period === 'week' ? stats.weekRevenueMinor : stats.monthRevenueMinor, 0);
}

// The server's totals, plus what this device recorded and they don't include.
export function buildResult(stats: DashboardStats | undefined, changes: ResultChange[], period: Period, now = new Date()): PeriodResult {
  const result = { ...(stats ? fromServer(stats, period, now) : EMPTY) };
  const start = START_OF[period](now).toISOString();
  for (const change of changes) {
    if (change.at < start || isCounted(change, stats)) continue;
    result.salesMinor += change.salesMinor;
    result.taxMinor += change.taxMinor;
    result.costMinor += change.costMinor;
    result.expensesMinor += change.expensesMinor;
    result.itemCount += change.itemCount;
    result.missingCostCount += change.missingCostCount;
    result.saleCount += change.kind === 'sale' ? 1 : 0;
  }
  return result;
}

export interface Verdict {
  kind: 'none' | 'unknown' | 'profit' | 'loss' | 'even';
  label: string;
  minor: number; // Never below 0. The label says which way it goes
}

// With some costs missing, the true profit can only be lower than what is
// known. So it is "at most", never a plain promise.
export function readVerdict(result: PeriodResult): Verdict {
  const { salesMinor, taxMinor, costMinor, expensesMinor, itemCount, missingCostCount } = result;
  const minor = salesMinor - taxMinor - costMinor - expensesMinor;
  const isPartial = missingCostCount > 0;
  if (itemCount === 0 && expensesMinor === 0) return { kind: 'none', label: 'No sales yet', minor: 0 };
  if (minor < 0) return { kind: 'loss', label: isPartial ? 'Loss, at least' : 'Loss', minor: -minor };
  if (isPartial && missingCostCount === itemCount) return { kind: 'unknown', label: 'Sales', minor: salesMinor };
  if (isPartial) return { kind: 'profit', label: 'Profit, at most', minor };
  return minor === 0 ? { kind: 'even', label: 'No profit, no loss', minor } : { kind: 'profit', label: 'Profit', minor };
}
