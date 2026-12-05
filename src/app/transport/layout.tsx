'use client';

import { Ambulance, LayoutDashboard } from 'lucide-react';
import { useTranslations } from 'next-intl';
import RoleShell from '@/components/layout/RoleShell';

const NAV = [
  { href: '/transport/dashboard', key: 'dashboard', icon: LayoutDashboard },
  { href: '/transport/requests', key: 'requests', icon: Ambulance },
] as const;

export default function TransportLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations('nav.transport');

  return (
    <RoleShell items={NAV.map(({ href, key, icon }) => ({ href, icon, label: t(key) }))}>
      {children}
    </RoleShell>
  );
}
