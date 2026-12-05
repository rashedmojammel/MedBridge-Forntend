'use client';

import { useParams } from 'next/navigation';
import ReferralDetail from '@/components/shared/ReferralDetail';

export default function ChwReferralDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params?.id);

  if (!Number.isFinite(id)) return null;

  return <ReferralDetail referralId={id} role="CHW" backHref="/chw/referrals" />;
}
