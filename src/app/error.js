'use client';
import KeepLoading from '@/components/ui/KeepLoading';
import Loading from '@/components/ui/PageSkeleton';

/** Si la página falla, queda su esqueleto y se reintenta sola. */
export default function ErrorPage({ reset }) {
  return (
    <KeepLoading reset={reset}>
      <Loading />
    </KeepLoading>
  );
}
