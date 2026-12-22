import { cn } from '@/lib/utils';
import { HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  // `lift` is for the card that overlaps a hero.
  elevation?: 'card' | 'lift';
}

const ELEVATION = { card: 'shadow-(--shadow-card)', lift: 'shadow-(--shadow-lift)' };

export function Card({ elevation = 'card', className, ...props }: CardProps) {
  return <div className={cn('rounded-2xl bg-card', ELEVATION[elevation], className)} {...props} />;
}
