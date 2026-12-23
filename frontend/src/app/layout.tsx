import '@fontsource-variable/inter/wght.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Providers } from './providers';
import { Toaster } from '@/components/ui/sonner';
import { CAPTURE_INSTALL_PROMPT } from '@/features/install/captureInstallPrompt';
import { ServiceWorkerRegister } from '@/components/layout/ServiceWorkerRegister';

export const metadata: Metadata = {
  title: 'Ordalee',
  description: 'Record your sales, know your profit every day, and share receipts on WhatsApp.',
  appleWebApp: { capable: true, title: 'Ordalee', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#4169DF',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: CAPTURE_INSTALL_PROMPT }} />
      </head>
      <body className="antialiased">
        <Providers>
          {children}
          <ServiceWorkerRegister />
          <Toaster position="bottom-center" mobileOffset={{ bottom: 100 }} />
        </Providers>
      </body>
    </html>
  );
}
