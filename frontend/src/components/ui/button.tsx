import { cn } from '@/lib/utils';
import { ButtonHTMLAttributes, forwardRef } from 'react';

interface ButtonStyle {
  variant?: 'primary' | 'outline' | 'ghost' | 'destructive' | 'destructive-solid';
  size?: 'default' | 'icon';
  className?: string;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyle;

const VARIANT = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary-strong',
  outline: 'border border-border bg-card hover:bg-muted',
  ghost: 'bg-transparent hover:bg-muted',
  destructive: 'bg-transparent text-destructive hover:bg-destructive-soft',
  'destructive-solid': 'bg-destructive text-white hover:bg-destructive/90',
};
const SIZE = { default: 'h-13 px-4', icon: 'h-12 w-12 shrink-0' };

// For links that should look like buttons.
export function buttonStyle({ variant = 'primary', size = 'default', className }: ButtonStyle = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-lg text-base font-semibold whitespace-nowrap',
    'transition duration-150 active:scale-[0.98]',
    'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
    'disabled:pointer-events-none disabled:opacity-50',
    VARIANT[variant], SIZE[size], className
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant, size, className, ...props }, ref) => (
    <button ref={ref} className={buttonStyle({ variant, size, className })} {...props} />
  )
);
Button.displayName = 'Button';
