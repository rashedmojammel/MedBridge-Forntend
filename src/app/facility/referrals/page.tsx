'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Ambulance, Building2, ClipboardList, ExternalLink, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import PageHeader from '@/components/shared/PageHeader';
import SearchBar from '@/components/shared/SearchBar';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Avatar from '@/components/ui/Avatar';
import Tabs from '@/components/ui/Tabs';
import EmptyState from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { useReferrals } from '@/hooks/useReferrals';
import { useDebounce } from '@/hooks/useDebounce';
import { useFormat } from '@/hooks/useFormat';

const VIEWS = [
  { key: 'incoming', status: 'SENT,UNDER_REVIEW', labelKey: 'incoming' },
  {
    key: 'active',
    status:
      'ACCEPTED,AWAITING_TRANSPORT,AWAITING_ARRIVAL,TRANSPORT_ASSIGNED,PICKED_UP,IN_TRANSIT',
    labelKey: 'active',
  },
  { key: 'awaitingArrival', status: 'AWAITING_ARRIVAL', labelKey: 'awaitingArrival' },
  { key: 'arrived', status: 'ARRIVED', labelKey: 'arrived' },
  { key: 'closed', status: 'COMPLETED,REJECTED,CANCELLED,EXPIRED', labelKey: 'closed' },
  { key: 'all', status: undefined, labelKey: 'all' },
] as const;

export default function FacilityReferralsPage() {
  const t = useTranslations('facility.queue');
  const tr = useTranslations('referrals');
  const tc = useTranslations('common');
  const tu = useTranslations('enums.urgency');
  const f = useFormat();

  const [view, setView] = useState<(typeof VIEWS)[number]['key']>('incoming');
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);
  const active = VIEWS.find((v) => v.key === view) ?? VIEWS[0];

  const { data, isLoading } = useReferrals({
    status: active.status,
    search: debounced || undefined,
    limit: 50,
  });
  const referrals = data?.items ?? [];

  return (
    <>
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        action={
          <Link href="/facility/dashboard">
            <Button variant="outline">
              <ClipboardList className="h-4 w-4" aria-hidden />
              {tc('back')}
            </Button>
          </Link>
        }
      />

      <Tabs
        tabs={VIEWS.map((v) => ({ key: v.key, label: t(v.labelKey) }))}
        active={view}
        onChange={(k) => setView(k as typeof view)}
        className="mb-4"
      />

      <div className="mb-4 max-w-md">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder={tr('searchPlaceholder')}
        />
      </div>

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : !referrals.length ? (
        <Card>
          <EmptyState
            icon={Send}
            title={t('emptyTitle')}
            description={search ? tr('noMatchesBody') : t('emptyBody')}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {referrals.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <Avatar name={r.patient?.fullName} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {r.patient?.fullName ?? tc('unknownPatient')}
                    </p>
                    <p className="truncate font-mono text-xs text-slate-500">
                      {f.digits(r.patient?.mrn)}
                      {r.referralCode ? ` · ${r.referralCode}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <Badge
                    tone={
                      r.urgency === 'EMERGENCY'
                        ? 'red'
                        : r.urgency === 'URGENT'
                          ? 'orange'
                          : 'gray'
                    }
                    dot
                  >
                    {tu.has(r.urgency) ? tu(r.urgency) : r.urgency}
                  </Badge>
                  <StatusBadge status={r.status} />
                </div>
              </div>

              <dl className="mt-3 space-y-2 text-sm">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    {tc('reason')}
                  </dt>
                  <dd className="mt-0.5 text-slate-700">{r.reason}</dd>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5" aria-hidden />
                    {r.referredBy?.fullName ?? tr('referredBy')}
                  </span>
                  {(r.assignedDepartment ?? r.department) && (
                    <span>{r.assignedDepartment ?? r.department}</span>
                  )}
                  {r.transportRequired && (
                    <span className="inline-flex items-center gap-1 text-purple-600">
                      <Ambulance className="h-3.5 w-3.5" aria-hidden />
                      {tr('transportNeeded')}
                    </span>
                  )}
                  {r.createdAt && (
                    <span>{tr('raised', { date: f.date(r.createdAt), ago: f.relative(r.createdAt) })}</span>
                  )}
                </div>
              </dl>

              <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
                <Link href={`/facility/referrals/${r.id}`}>
                  <Button size="sm" variant="outline">
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    {tc('viewDetails')}
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
