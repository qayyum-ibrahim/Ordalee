import { cn } from '@/lib/utils';

interface HeroProps {
  children: React.ReactNode;
  className?: string;
}

// The one blue area on a screen. The card after it overlaps by 56px (-mt-14).
export function Hero({ children, className }: HeroProps) {
  return (
    <div className={cn(
      'relative overflow-hidden rounded-b-3xl bg-linear-to-b from-hero-from to-hero-to px-5 pt-6 pb-20 text-white md:rounded-3xl md:px-8 md:pt-8',
      className
    )}>
      <div aria-hidden="true" className="absolute -top-32 left-24 h-44 w-44 rotate-[18deg] rounded-[2.5rem] bg-primary-strong/20" />
      <div aria-hidden="true" className="absolute -right-12 -bottom-16 h-44 w-44 rotate-[18deg] rounded-[2.5rem] bg-primary-strong/40" />
      <div className="relative">{children}</div>
    </div>
  );
}
