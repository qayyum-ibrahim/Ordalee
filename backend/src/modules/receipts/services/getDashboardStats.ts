import { Types } from 'mongoose';
import { IReceipt, Receipt } from '../models/Receipt.model';
import { Expense } from '../../expenses/models/Expense.model';
import { startOfBusinessDay, startOfBusinessWeek, startOfBusinessMonth } from '../../../shared/utils/businessTime';

// Everything needed to work out profit for one period:
// sales - tax - cost of goods - expenses.
export interface PeriodResult {
  salesMinor: number; // What customers were charged, tax included
  taxMinor: number; // Collected for the government, so not income
  costMinor: number; // Only of items with a cost
  expensesMinor: number;
  saleCount: number;
  itemCount: number;
  missingCostCount: number; // Items with no cost
}

export interface DashboardStats {
  asOf: Date;
  today: PeriodResult;
  week: PeriodResult;
  month: PeriodResult;
  recentReceipts: IReceipt[];
  // For older installed copies of the app.
  todayRevenueMinor: number;
  weekRevenueMinor: number;
  monthRevenueMinor: number;
  todayReceiptCount: number;
}

export async function getDashboardStats(businessId: string): Promise<DashboardStats> {
  const now = new Date();
  const id = new Types.ObjectId(businessId);
  const starts = { today: startOfBusinessDay(now), week: startOfBusinessWeek(now), month: startOfBusinessMonth(now) };
  // A week can start in the month before.
  const earliest = starts.week < starts.month ? starts.week : starts.month;

  const sales = (from: Date) => [
    { $match: { clientCreatedAt: { $gte: from } } },
    {
      $group: {
        _id: null,
        salesMinor: { $sum: '$totalMinor' },
        taxMinor: { $sum: '$taxAmountMinor' },
        costMinor: { $sum: { $ifNull: ['$costTotalMinor', 0] } },
        saleCount: { $sum: 1 },
        itemCount: { $sum: { $size: '$items' } },
        // Sales from before costs existed have no cost on any item.
        missingCostCount: { $sum: { $ifNull: ['$missingCostCount', { $size: '$items' }] } },
      },
    },
  ];
  const spent = (from: Date) => [{ $match: { clientCreatedAt: { $gte: from } } }, { $group: { _id: null, sum: { $sum: '$amountMinor' } } }];

  const [[sold], [expenses], recentReceipts] = await Promise.all([
    Receipt.aggregate([
      { $match: { businessId: id, status: 'completed', clientCreatedAt: { $gte: earliest } } },
      { $facet: { today: sales(starts.today), week: sales(starts.week), month: sales(starts.month) } },
    ]),
    Expense.aggregate([
      { $match: { businessId: id, removedAt: { $exists: false }, clientCreatedAt: { $gte: earliest } } },
      { $facet: { today: spent(starts.today), week: spent(starts.week), month: spent(starts.month) } },
    ]),
    Receipt.find({ businessId: id, status: 'completed' }).sort({ clientCreatedAt: -1 }).limit(5),
  ]);

  const result = (period: 'today' | 'week' | 'month'): PeriodResult => {
    const row = sold[period][0];
    return {
      salesMinor: row?.salesMinor ?? 0,
      taxMinor: row?.taxMinor ?? 0,
      costMinor: row?.costMinor ?? 0,
      expensesMinor: expenses[period][0]?.sum ?? 0,
      saleCount: row?.saleCount ?? 0,
      itemCount: row?.itemCount ?? 0,
      missingCostCount: row?.missingCostCount ?? 0,
    };
  };
  const [today, week, month] = [result('today'), result('week'), result('month')];

  return {
    asOf: now, today, week, month, recentReceipts,
    todayRevenueMinor: today.salesMinor,
    weekRevenueMinor: week.salesMinor,
    monthRevenueMinor: month.salesMinor,
    todayReceiptCount: today.saleCount,
  };
}
