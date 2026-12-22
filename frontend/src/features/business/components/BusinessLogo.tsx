import { getOptimizedImageUrl } from '@/lib/utils/cloudinaryImage';
import { Business } from '../api/businessApi';

export function BusinessLogo({ business }: { business: Business }) {
  const initials = business.name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase();
  return (
    <div className="flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary-soft font-bold text-primary">
      {business.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={getOptimizedImageUrl(business.logoUrl, { width: 128, height: 128 })} alt="" className="h-full w-full object-cover" />
      ) : initials}
    </div>
  );
}
