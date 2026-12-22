import { cn } from '@/lib/utils';
import { formatMinor } from '@/lib/utils/money';

interface MoneyProps {
  minor: number;
  currency: string;
  className?: string;
}

// The number, with the currency sign lighter than the figures.
export function Money({ minor, currency, className }: MoneyProps) {
  const [, sign, figures] = formatMinor(minor, currency).match(/^([^\d]*)(.*)$/)!;
  return (
    <span className={cn('font-semibold whitespace-nowrap tabular-nums', className)}>
      <span className="font-light opacity-65">{sign}</span>{figures}
    </span>
  );
}

// A large amount that shrinks to fit its box, so it is never cut or wrapped.
export function FitMoney({ minor, currency, maxRem, className }: MoneyProps & { maxRem: number }) {
  const length = formatMinor(minor, currency).length;
  return (
    <span className="@container block">
      <span className="block leading-tight" style={{ fontSize: `min(${maxRem}rem, ${(100 / (length * 0.62)).toFixed(2)}cqi)` }}>
        <Money minor={minor} currency={currency} className={cn('font-medium tracking-tight', className)} />
      </span>
    </span>
  );
}
