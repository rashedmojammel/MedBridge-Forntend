'use client';

import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  Ambulance,
  CheckCircle2,
  ClipboardList,
  UserCheck,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import PageHeader from '@/components/shared/PageHeader';
import StatCard from '@/components/shared/StatCard';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import { ListSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { useTransportStats } from '@/hooks/useStats';
import { useTransports } from '@/hooks/useTransports';
import { useFormat } from '@/hooks/useFormat';

export default function TransportDashboardPage() {
  const t = useTranslations('transport.dashboard');
  const tq = useTranslations('transport.queue');
  const tf = useTranslations('transport.fields');
  const tp = useTranslations('enums.transportPriority');
  const tc = useTranslations('common');
  const f = useFormat();

  const { data: stats, isLoading: statsLoading } = useTransportStats();
  const { data, isLoading } = useTransports({ status: 'REQUESTED', limit: 5 });
  const requests = data?.items ?? [];

  return (
    <>
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        action={
          <Link href="/transport/requests">
            <Button>
              <ClipboardList className="h-4 w-4" aria-hidden />
              {t('viewQueue')}
            </Button>
          </Link>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statsLoading ? (
          Array.from({ length: 5 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard
              icon={Ambulance}
              value={f.num(stats?.requested ?? 0)}
              label={t('statOpen')}
              tone="orange"
              index={0}
            />
            <StatCard
              icon={UserCheck}
              value={f.num(stats?.assignedToMe ?? 0)}
              label={t('statAssigned')}
              tone="purple"
              index={1}
            />
            <StatCard
              icon={Activity}
              value={f.num(stats?.active ?? 0)}
              label={t('statActive')}
              tone="blue"
              index={2}
            />
            <StatCard
              icon={AlertTriangle}
              value={f.num(stats?.emergencyOpen ?? 0)}
              label={t('statEmergency')}
              tone="red"
              index={3}
            />
            <StatCard
              icon={CheckCircle2}
              value={f.num(stats?.completedInPeriod ?? 0)}
              label={t('statCompleted')}
              tone="green"
              index={4}
            />
          </>
        )}
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900">{t('queueTitle')}</h3>
          <Link
            href="/transport/requests"
            className="text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            {tc('viewAll')}
          </Link>
        </div>

        {isLoading ? (
          <ListSkeleton rows={4} />
        ) : !requests.length ? (
          <EmptyState icon={Ambulance} title={t('empty')} description={tq('emptyBody')} />
        ) : (
          <div className="space-y-2">
            {requests.map((r) => (
              <Link
                key={r.id}
                href={`/transport/requests/${r.id}`}
                className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50"
              >
                <Ambulance className="h-5 w-5 shrink-0 text-purple-500" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {r.referral?.patient?.fullName ?? tc('unknownPatient')}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {r.pickupLocation} → {r.destinationFacilityName}
                  </p>
                </div>
                <Badge
                  tone={
                    r.priority === 'EMERGENCY'
                      ? 'red'
                      : r.priority === 'URGENT'
                        ? 'orange'
                        : 'gray'
                  }
                  dot
                >
                  {tp.has(r.priority) ? tp(r.priority) : r.priority}
                </Badge>
                <StatusBadge status={r.status} />
                <span className="text-xs text-slate-400">{f.relative(r.createdAt)}</span>
                <span className="sr-only">{tf('code', { code: r.transportCode ?? r.id })}</span>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
