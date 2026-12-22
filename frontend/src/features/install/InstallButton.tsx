'use client';

import { ReactNode, useState } from 'react';
import { CirclePlus, Download, EllipsisVertical, Share } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { offlineDb } from '@/lib/offline/db';
import { InstallMode, openInstallPrompt, useInstallMode } from './installStore';

const ICON = 'mx-0.5 inline h-5 w-5 align-text-bottom text-primary';

const STEPS: Record<Exclude<InstallMode, 'prompt'>, { intro: string; steps: ReactNode[] }> = {
  ios: {
    intro: 'iPhone and iPad ask you to do this by hand. It takes a few seconds.',
    steps: [
      <>Tap <Share className={ICON} aria-hidden="true" /> <b>Share</b>. If you can&apos;t see it, tap <b>•••</b> first.</>,
      <>Scroll down and tap <CirclePlus className={ICON} aria-hidden="true" /> <b>Add to Home Screen</b>. You may need to tap <b>View More</b>.</>,
      <>If you see <b>Open as Web App</b>, leave it on. Then tap <b>Add</b>.</>,
    ],
  },
  android: {
    intro: 'Install it from your browser menu.',
    steps: [
      <>Tap the browser menu <EllipsisVertical className={ICON} aria-hidden="true" />.</>,
      <>Tap <b>Install app</b> or <b>Add to Home screen</b>.</>,
      <>Tap <b>Install</b> or <b>Add</b>.</>,
    ],
  },
  'in-app': {
    intro: 'You opened Ordalee inside another app, and that app can’t install it.',
    steps: [
      <>Copy the link below.</>,
      <>Open <b>Safari</b> on iPhone, or <b>Chrome</b> on Android.</>,
      <>Paste the link, then tap <b>Install app</b> again.</>,
    ],
  },
};

interface InstallButtonProps {
  variant?: 'primary' | 'outline' | 'ghost';
  className?: string;
  children?: ReactNode;
}

// Shows nothing when Ordalee is already installed or can't be installed.
export function InstallButton({ variant = 'outline', className, children }: InstallButtonProps) {
  const mode = useInstallMode();
  const [isOpen, setIsOpen] = useState(false);
  const [unsynced, setUnsynced] = useState(0);

  if (!mode) return null;

  async function handleClick() {
    if (mode === 'prompt') return openInstallPrompt();
    setUnsynced(await offlineDb.pendingReceipts.count().catch(() => 0));
    setIsOpen(true);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      toast.success('Link copied.');
    } catch {
      toast.error(`Couldn't copy. The link is ${window.location.origin}`);
    }
  }

  const help = mode === 'prompt' ? null : STEPS[mode];

  return (
    <>
      <Button type="button" variant={variant} className={className} onClick={() => void handleClick()}>
        <Download className="h-5 w-5" />{children ?? 'Install app'}
      </Button>

      {help && (
        <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
          <AlertDialogContent className="max-h-[90dvh] w-[calc(100%-2.5rem)] overflow-y-auto rounded-2xl bg-card p-5 shadow-(--shadow-lift)">
            <div>
              <AlertDialogTitle className="text-lg font-semibold">Install Ordalee</AlertDialogTitle>
              <AlertDialogDescription className="mt-1 text-base text-muted-foreground">{help.intro}</AlertDialogDescription>
            </div>
            <ol className="space-y-3">
              {help.steps.map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">{i + 1}</span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
            {/* On iPhone the installed app starts with its own empty storage. */}
            {mode === 'ios' && (
              <p className="rounded-xl bg-panel p-3 text-sm text-muted-foreground">
                The first time you open it from your Home Screen, use the internet and log in once.
              </p>
            )}
            {mode !== 'android' && unsynced > 0 && (
              <p role="alert" className="rounded-xl bg-warning-soft p-3 text-sm text-warning">
                {unsynced} receipt{unsynced === 1 ? ' is' : 's are'} still waiting to sync here. Connect to the internet and let {unsynced === 1 ? 'it' : 'them'} sync before you switch.
              </p>
            )}
            <div className="space-y-2">
              {mode === 'in-app' && <Button className="w-full" onClick={() => void copyLink()}>Copy link</Button>}
              <AlertDialogCancel className="w-full" variant={mode === 'in-app' ? 'outline' : 'primary'}>
                {mode === 'in-app' ? 'Close' : 'Got it'}
              </AlertDialogCancel>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
