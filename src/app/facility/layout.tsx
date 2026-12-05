'use client';

import { LayoutDashboard, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import RoleShell from '@/components/layout/RoleShell';

const NAV = [
  { href: '/facility/dashboard', key: 'dashboard', icon: LayoutDashboard },
  { href: '/facility/referrals', key: 'referrals', icon: Send },
] as const;

export default function FacilityLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations('nav.facility');

  return (
    <RoleShell items={NAV.map(({ href, key, icon }) => ({ href, icon, label: t(key) }))}>
      {children}
    </RoleShell>
  );
}
