import { notFound } from 'next/navigation';
import OutletPage, { outletMetadata } from '@/components/shop/OutletPage';

/** /outlet?page=2 (config/shopRoutes.js). */
export const revalidate = 604800;
export const generateStaticParams = () => [];
export const metadata = outletMetadata;

export default async function OutletListingPage({ params }) {
  const { page } = await params;
  if (!/^[1-9]\d{0,4}$/.test(page)) notFound();
  return <OutletPage page={Number(page)} />;
}
