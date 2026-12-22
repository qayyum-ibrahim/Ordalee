'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { InstallButton } from './InstallButton';
import { useInstallMode } from './installStore';

const HIDDEN_KEY = 'ordalee.hide-install-card';

function isHidden(): boolean {
  try {
    return localStorage.getItem(HIDDEN_KEY) === 'yes';
  } catch {
    return false;
  }
}

// The offer on the home screen. Closing it is for good: the button stays in
// Settings.
export function InstallCard({ className }: { className?: string }) {
  const mode = useInstallMode();
  const [hidden, setHidden] = useState(isHidden);

  if (!mode || hidden) return null;

  function hide() {
    try {
      localStorage.setItem(HIDDEN_KEY, 'yes');
    } catch {
      // It comes back next time.
    }
    setHidden(true);
  }

  return (
    <div className={className}>
      <Card className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-semibold">Put Ordalee on your phone</p>
            <p className="text-sm text-muted-foreground">Open it with one tap, even with no internet.</p>
          </div>
          <Button variant="ghost" size="icon" className="-mt-2 -mr-2 text-muted-foreground" aria-label="Hide this" onClick={hide}>
            <X className="h-5 w-5" />
          </Button>
        </div>
        <InstallButton variant="primary" className="mt-3 w-full" />
      </Card>
    </div>
  );
}
