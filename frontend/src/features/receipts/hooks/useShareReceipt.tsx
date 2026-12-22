'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Receipt } from '../api/receiptsApi';
import { Business } from '@/features/business/api/businessApi';

async function importWithRetry<T>(importFn: () => Promise<T>, retries = 2, delayMs = 800): Promise<T> {
  try {
    return await importFn();
  } catch (error) {
    if (retries <= 0) throw error;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    return importWithRetry(importFn, retries - 1, delayMs);
  }
}

// Gets the PDF engine and its fonts onto the device before they are needed,
// so receipts can be shared with no internet. Downloaded once, then kept.
export function warmReceiptPdf(): () => void {
  const timer = setTimeout(() => {
    if (!navigator.onLine) return;
    // Errors are fine here: generatePdfBlob tries again at click time.
    Promise.all([
      import('@react-pdf/renderer'),
      import('../pdf/ReceiptDocument'),
      fetch('/fonts/NotoSans-Regular.ttf'),
      fetch('/fonts/NotoSans-Bold.ttf'),
    ]).catch(() => {});
  }, 3000); // Let the screen load first.
  return () => clearTimeout(timer);
}

async function generatePdfBlob(receipt: Receipt, business: Business): Promise<Blob> {
  const [{ pdf }, { ReceiptDocument }] = await Promise.all([
    importWithRetry(() => import('@react-pdf/renderer')),
    importWithRetry(() => import('../pdf/ReceiptDocument')),
  ]);
  return pdf(<ReceiptDocument receipt={receipt} business={business} />).toBlob();
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function useShareReceipt() {
  const [isGenerating, setIsGenerating] = useState(false);

  async function downloadPdf(receipt: Receipt, business: Business) {
    setIsGenerating(true);
    try {
      const blob = await generatePdfBlob(receipt, business);
      triggerDownload(blob, `${receipt.receiptNumber}.pdf`);
    } catch {
      toast.error("Couldn't prepare the PDF. Check your connection and try again.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function shareToWhatsApp(receipt: Receipt, business: Business) {
    setIsGenerating(true);
    try {
      const blob = await generatePdfBlob(receipt, business);
      const filename = `${receipt.receiptNumber}.pdf`;
      const file = new File([blob], filename, { type: 'application/pdf' });
      const shareText = `Receipt ${receipt.receiptNumber} from ${business.name} — thank you for your business!`;

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: filename, text: shareText });
        return;
      }
      triggerDownload(blob, filename);
      window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      toast.error("Couldn't prepare the receipt. Check your connection and try again.");
    } finally {
      setIsGenerating(false);
    }
  }

  return { isGenerating, downloadPdf, shareToWhatsApp };
}