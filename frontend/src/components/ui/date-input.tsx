import { cn } from '@/lib/utils';
import { Input } from './input';

// iPhones give date boxes their own width, centre the text and ignore the
// box they sit in. These styles make them behave like every other input.
export function DateInput({ className, ...props }: Omit<React.ComponentProps<typeof Input>, 'type'>) {
  return (
    <Input type="date"
      className={cn(
        'm-0 flex max-w-full appearance-none items-center px-3 text-left',
        '[&::-webkit-date-and-time-value]:m-0 [&::-webkit-date-and-time-value]:text-left',
        '[&::-webkit-calendar-picker-indicator]:m-0',
        className
      )}
      {...props}
    />
  );
}
