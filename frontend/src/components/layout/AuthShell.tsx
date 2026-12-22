import { Card } from '@/components/ui/card';
import { Hero } from './Hero';

interface AuthShellProps {
  tagline?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

// Shared frame for every screen before the main app.
export function AuthShell({ tagline, children, footer }: AuthShellProps) {
  return (
    <main className="mx-auto min-h-dvh max-w-md pb-10 md:pt-10">
      <Hero className="pt-14 pb-28 md:pt-14">
        <p className="text-[1.625rem] leading-8 font-bold">Ordalee</p>
        {tagline && <p className="mt-2 max-w-72 text-lg leading-7">{tagline}</p>}
      </Hero>
      <Card elevation="lift" className="relative mx-5 -mt-20 p-5 md:p-7">{children}</Card>
      {footer && <div className="mt-6 px-5 text-center text-base text-muted-foreground">{footer}</div>}
    </main>
  );
}
