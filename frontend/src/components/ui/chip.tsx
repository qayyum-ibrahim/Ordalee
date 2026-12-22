import { cn } from '@/lib/utils';

interface ChipGroupProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  scroll?: boolean;
}

export function ChipGroup<T extends string>({ label, options, value, onChange, scroll }: ChipGroupProps<T>) {
  return (
    <div role="group" aria-label={label}
      className={cn('flex gap-2', scroll ? '-mx-5 overflow-x-auto px-5 py-1 [scrollbar-width:none]' : 'flex-wrap')}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}
          className={cn(
            // 40px to look at, 48px to touch.
            'relative h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors after:absolute after:-inset-y-1 after:inset-x-0',
            'outline-none focus-visible:ring-2 focus-visible:ring-ring',
            option.value === value ? 'border-primary bg-primary-soft text-primary' : 'border-border bg-card hover:bg-muted'
          )}>
          {option.label}
        </button>
      ))}
    </div>
  );
}
