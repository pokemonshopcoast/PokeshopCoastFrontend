import OutletPage, { outletMetadata } from '@/components/shop/OutletPage';

export const revalidate = 86400;

export const metadata = outletMetadata;

export default function Outlet() {
  return <OutletPage />;
}
