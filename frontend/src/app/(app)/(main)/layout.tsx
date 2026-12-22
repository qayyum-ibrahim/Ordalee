import { RequireBusiness } from '@/features/business/components/RequireBusiness';
import { BottomNav } from '@/components/layout/BottomNav';
import { NewReceiptFab } from '@/components/layout/NewReceiptFab';
import { OfflineBar } from '@/components/layout/OfflineBar';
import { OfflineToastListener } from '@/components/layout/OfflineToastListener';
import { SideNav } from '@/components/layout/SideNav';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireBusiness>
      <SideNav />
      <div className="md:pl-56">
        <OfflineBar />
        <main className="mx-auto max-w-[60rem] pb-40 md:p-8">{children}</main>
      </div>
      <NewReceiptFab />
      <BottomNav />
      <OfflineToastListener />
    </RequireBusiness>
  );
}
