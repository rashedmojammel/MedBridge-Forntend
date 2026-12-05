'use client';

import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  Ambulance,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import PageHeader from '@/components/shared/PageHeader';
import StatCard from '@/components/shared/StatCard';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Alert from '@/components/ui/Alert';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Avatar from '@/components/ui/Avatar';
import EmptyState from '@/components/ui/EmptyState';
import { ListSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { useFacilityStats } from '@/hooks/useStats';
import { useReferrals } from '@/hooks/useReferrals';
import { useFormat } from '@/hooks/useFormat';

export default function FacilityDashboardPage() {
  const t = useTranslations('facility.dashboard');
  const ts = useTranslations('enums.status');
  const tu = useTranslations('enums.urgency');
  const tc = useTranslations('common');
  const f = useFormat();

  const { data: stats, isLoading: statsLoading } = useFacilityStats();
  const { data: referralPage, isLoading } = useReferrals({ limit: 5 });
  const referrals = referralPage?.items ?? [];
  const noFacility = !statsLoading && stats && stats.facility === null;

  return (
    <>
      <PageHeader
        title={t('title')}
        subtitle={
          stats?.facility
            ? t('subtitle', { facility: stats.facility.name })
            : undefined
        }
        action={
          <Link href="/facility/referrals">
            <Button>
              <ClipboardList className="h-4 w-4" aria-hidden />
              {t('viewQueue')}
            </Button>
          </Link>
        }
      />

      {noFacility ? (
        <Alert tone="warning" title={t('noFacilityTitle')} className="mb-4">
          {t('noFacilityBody')}
        </Alert>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {statsLoading ? (
              Array.from({ length: 5 }).map((_, i) => <StatCardSkeleton key={i} />)
            ) : (
              <>
                <StatCard
                  icon={Clock}
                  value={f.num(stats?.received.waitingReview ?? 0)}
                  label={t('statIncoming')}
                  tone="orange"
                  index={0}
                />
                <StatCard
                  icon={AlertTriangle}
                  value={f.num(stats?.received.emergency ?? 0)}
                  label={t('statEmergency')}
                  tone="red"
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
                  icon={Ambulance}
                  value={f.num(stats?.awaitingArrival ?? 0)}
                  label={t('statAwaitingArrival')}
                  tone="purple"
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
              <h3 className="text-sm font-semibold text-slate-900">{t('recentTitle')}</h3>
              <Link
                href="/facility/referrals"
                className="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                {tc('viewAll')}
              </Link>
            </div>

            {isLoading ? (
              <ListSkeleton rows={4} />
            ) : !referrals.length ? (
              <EmptyState
                icon={Building2}
                title={t('allClear')}
                description={t('viewQueue')}
              />
            ) : (
              <div className="space-y-2">
                {referrals.map((r) => (
                  <Link
                    key={r.id}
                    href={`/facility/referrals/${r.id}`}
                    className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50"
                  >
                    <Avatar name={r.patient?.fullName} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {r.patient?.fullName ?? tc('unknownPatient')}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        <span className="font-mono">{f.digits(r.patient?.mrn)}</span>
                        {r.referralCode ? ` · ${r.referralCode}` : ''}
                        {r.referredBy?.fullName ? ` · ${r.referredBy.fullName}` : ''}
                      </p>
                    </div>
                    <Badge tone={r.urgency === 'EMERGENCY' ? 'red' : r.urgency === 'URGENT' ? 'orange' : 'gray'}>
                      {tu.has(r.urgency) ? tu(r.urgency) : r.urgency}
                    </Badge>
                    <StatusBadge status={r.status} />
                    {r.createdAt && (
                      <span className="text-xs text-slate-400">{f.relative(r.createdAt)}</span>
                    )}
                    <span className="sr-only">{ts.has(r.status) ? ts(r.status) : r.status}</span>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </>
  );
}
