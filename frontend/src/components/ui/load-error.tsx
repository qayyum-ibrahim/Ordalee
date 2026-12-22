import { Button } from './button';
import { Card } from './card';

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card role="alert" className="p-6 text-center">
      <p>{message}</p>
      <p className="mt-1 text-sm text-muted-foreground">Check your internet and try again.</p>
      <Button variant="outline" className="mt-4 w-full" onClick={onRetry}>Try again</Button>
    </Card>
  );
}
