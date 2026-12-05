'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Ambulance, ExternalLink, MapPin } from 'lucide-react';
import { useTranslations } from 'next-intl';
import PageHeader from '@/components/shared/PageHeader';
import SearchBar from '@/components/shared/SearchBar';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Tabs from '@/components/ui/Tabs';
import EmptyState from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAcceptTransport, useTransports } from '@/hooks/useTransports';
import { useDebounce } from '@/hooks/useDebounce';
import { useFormat } from '@/hooks/useFormat';
import { apiError } from '@/lib/api';
import type { TransportRequest } from '@/types';

type ViewKey = 'unassigned' | 'mine' | 'active' | 'completed' | 'cancelled' | 'all';

const VIEWS: { key: ViewKey; status?: string; mine?: string; labelKey: string }[] = [
  { key: 'unassigned', status: 'REQUESTED', labelKey: 'unassigned' },
  { key: 'mine', mine: 'true', labelKey: 'mine' },
  {
    key: 'active',
    status: 'ASSIGNED,ACCEPTED,PICKUP_CONFIRMED,IN_TRANSIT,ARRIVED',
    labelKey: 'active',
  },
  { key: 'completed', status: 'COMPLETED', labelKey: 'completed' },
  { key: 'cancelled', status: 'CANCELLED,REJECTED', labelKey: 'cancelled' },
  { key: 'all', labelKey: 'all' },
];

export default function TransportRequestsPage() {
  const t = useTranslations('transport.queue');
  const tf = useTranslations('transport.fields');
  const tp = useTranslations('enums.transportPriority');
  const tc = useTranslations('common');
  const f = useFormat();

  const [view, setView] = useState<ViewKey>('unassigned');
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);
  const active = VIEWS.find((v) => v.key === view) ?? VIEWS[0];

  const { data, isLoading } = useTransports({
    status: active.status,
    mine: active.mine,
    search: debounced || undefined,
    limit: 50,
  });
  const requests = data?.items ?? [];

  return (
    <>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />

      <Tabs
        tabs={VIEWS.map((v) => ({ key: v.key, label: t(v.labelKey) }))}
        active={view}
        onChange={(k) => setView(k as ViewKey)}
        className="mb-4"
      />

      <div className="mb-4 max-w-md">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder={tc('search')}
        />
      </div>

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : !requests.length ? (
        <Card>
          <EmptyState
            icon={Ambulance}
            title={t('emptyTitle')}
            description={search ? tc('tryAnotherSearch') : t('emptyBody')}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {requests.map((request) => (
            <Card key={request.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="rounded-lg bg-purple-50 p-2 text-purple-600">
                    <Ambulance className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {request.referral?.patient?.fullName ?? tc('unknownPatient')}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {tf('code', { code: request.transportCode ?? `#${request.id}` })}
                      {request.referral?.referralCode ? ` · ${request.referral.referralCode}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <Badge
                    tone={
                      request.priority === 'EMERGENCY'
                        ? 'red'
                        : request.priority === 'URGENT'
                          ? 'orange'
                          : 'gray'
                    }
                    dot
                  >
                    {tp.has(request.priority) ? tp(request.priority) : request.priority}
                  </Badge>
                  <StatusBadge status={request.status} />
                </div>
              </div>

              <div className="mt-3 flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-sm">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                <div className="min-w-0">
                  <p className="truncate text-slate-700">{request.pickupLocation}</p>
                  <p className="truncate text-xs text-slate-500">
                    {request.pickupArea ? `${request.pickupArea} · ` : ''}→{' '}
                    {request.destinationFacilityName}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>
                  {tf('requestedBy')}: {request.requestedBy?.fullName ?? tc('dash')}
                </span>
                <span>
                  {tf('assignedTo')}: {request.assignedCoordinator?.fullName ?? tf('unassigned')}
                </span>
                {request.createdAt && <span>{f.relative(request.createdAt)}</span>}
              </div>

              {request.specialInstructions && (
                <p className="mt-2 rounded-lg border-l-2 border-l-amber-500 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {request.specialInstructions}
                </p>
              )}

              <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                {request.status === 'REQUESTED' && <QuickAccept request={request} />}
                <Link href={`/transport/requests/${request.id}`}>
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

function QuickAccept({ request }: { request: TransportRequest }) {
  const { toast } = useToast();
  const accept = useAcceptTransport(request.id);
  const t = useTranslations('transport.actions');
  const tm = useTranslations('transport.messages');

  return (
    <Button
      size="sm"
      loading={accept.isPending}
      onClick={() =>
        accept.mutate(undefined, {
          onSuccess: () => toast(tm('accepted')),
          onError: (e) => toast(apiError(e, tm('actionFailed')), 'error'),
        })
      }
    >
      {t('accept')}
    </Button>
  );
}
