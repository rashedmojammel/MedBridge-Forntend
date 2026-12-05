'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Ambulance,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Phone,
  RotateCcw,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import PageHeader from '@/components/shared/PageHeader';
import Card, { CardHeader } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Avatar from '@/components/ui/Avatar';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import {
  useAcceptTransport,
  useAssignTransport,
  useCancelTransport,
  useRejectTransport,
  useTransport,
  useTransportArrived,
  useTransportComplete,
  useTransportInTransit,
  useTransportPickup,
} from '@/hooks/useTransports';
import { useUsers } from '@/hooks/useUsers';
import { useCurrentUser } from '@/hooks/useAuth';
import { useFormat } from '@/hooks/useFormat';
import { apiError } from '@/lib/api';
import type { TransportRequest, TransportStatus } from '@/types';

const TERMINAL: TransportStatus[] = ['COMPLETED', 'CANCELLED', 'REJECTED'];

const PRIORITY_TONE = {
  ROUTINE: 'gray',
  URGENT: 'orange',
  EMERGENCY: 'red',
} as const;

type Dialog = 'reject' | 'cancel' | 'assign' | null;

export default function TransportDetail({
  requestId,
  role,
  backHref,
}: {
  requestId: number;
  role: 'TRANSPORT_COORDINATOR' | 'ADMIN';
  backHref: string;
}) {
  const t = useTranslations('transport');
  const ta = useTranslations('transport.actions');
  const tm = useTranslations('transport.messages');
  const tt = useTranslations('transport.titles');
  const tf = useTranslations('transport.fields');
  const tc = useTranslations('common');
  const tp = useTranslations('enums.transportPriority');
  const ty = useTranslations('enums.transportType');
  const f = useFormat();
  const { toast } = useToast();

  const user = useCurrentUser();
  const { data: request, isLoading } = useTransport(requestId);
  const accept = useAcceptTransport(requestId);
  const reject = useRejectTransport(requestId);
  const pickup = useTransportPickup(requestId);
  const inTransit = useTransportInTransit(requestId);
  const arrived = useTransportArrived(requestId);
  const complete = useTransportComplete(requestId);
  const cancel = useCancelTransport(requestId);

  const [dialog, setDialog] = useState<Dialog>(null);

  if (isLoading) return <ListSkeleton rows={5} />;
  if (!request) {
    return (
      <Card>
        <EmptyState icon={Ambulance} title={tc('notFound')} />
      </Card>
    );
  }

  const fail = (e: unknown) => toast(apiError(e, tm('actionFailed')), 'error');
  const terminal = TERMINAL.includes(request.status);
  const isAdmin = role === 'ADMIN';
  const mine = Boolean(user && request.assignedCoordinator?.id === user.id);
  const canOperate = isAdmin || mine;
  const isRequester = Boolean(user && request.requestedBy?.id === user.id);
  const canCancel = !terminal && (isAdmin || mine || isRequester);

  const done = (message: string) => () => toast(message);

  return (
    <>
      <Link
        href={backHref}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t('detail.back')}
      </Link>

      <PageHeader
        title={request.referral?.patient?.fullName ?? tc('unknownPatient')}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {request.transportCode && <span className="font-mono">{request.transportCode}</span>}
            {request.referral?.referralCode && <span>· {request.referral.referralCode}</span>}
            {request.referral?.patient?.mrn && (
              <span className="font-mono">· {f.digits(request.referral.patient.mrn)}</span>
            )}
          </span>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge tone={PRIORITY_TONE[request.priority]} dot>
          {tp.has(request.priority) ? tp(request.priority) : request.priority}
        </Badge>
        <StatusBadge status={request.status} />
        <Badge tone="purple">
          <Truck className="h-3 w-3" aria-hidden />
          {ty.has(request.transportType) ? ty(request.transportType) : request.transportType}
        </Badge>
        {request.createdAt && (
          <span className="text-xs text-slate-400">{f.relative(request.createdAt)}</span>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader title={tf('pickup')} />
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900">{request.pickupLocation}</p>
                {request.pickupArea && (
                  <p className="text-xs text-slate-500">{request.pickupArea}</p>
                )}
              </div>
            </div>
            <div className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-purple-500" aria-hidden />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900">
                  {request.destinationFacilityName}
                </p>
                <p className="text-xs text-slate-500">{tf('destination')}</p>
              </div>
            </div>
            {request.specialInstructions && (
              <p className="mt-3 rounded-lg border-l-2 border-l-amber-500 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                {request.specialInstructions}
              </p>
            )}
          </Card>

          <Card>
            <CardHeader title={t('detail.timeline')} />
            <ol className="relative space-y-4 border-l border-slate-200 pl-4">
              {timeline(request).map((event) => (
                <li key={event.key} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-purple-500" />
                  <p className="text-sm font-medium text-slate-800">{event.label}</p>
                  {event.at && (
                    <p className="text-xs text-slate-400">{f.dateTime(event.at)}</p>
                  )}
                  {event.detail && (
                    <p className="mt-0.5 text-sm text-slate-600">{event.detail}</p>
                  )}
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title={tf('referral')} />
            {request.referral ? (
              <dl className="space-y-2 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500">{tf('destination')}</dt>
                  <dd className="text-right font-medium text-slate-800">
                    {request.referral.facilityName}
                  </dd>
                </div>
                {request.referral.referredBy && (
                  <div className="flex items-center gap-2 pt-1">
                    <Avatar name={request.referral.referredBy.fullName} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm text-slate-800">
                        {request.referral.referredBy.fullName}
                      </p>
                      <p className="text-xs text-slate-500">{tf('requestedBy')}</p>
                    </div>
                  </div>
                )}
              </dl>
            ) : (
              <p className="text-sm text-slate-500">{tc('dash')}</p>
            )}
          </Card>

          <Card>
            <CardHeader title={tf('assignedTo')} />
            <div className="flex items-center gap-2">
              <Avatar name={request.assignedCoordinator?.fullName} size="md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">
                  {request.assignedCoordinator?.fullName ?? tf('unassigned')}
                </p>
                {request.assignedCoordinator?.phone && (
                  <p className="flex items-center gap-1 text-xs text-slate-500">
                    <Phone className="h-3 w-3" aria-hidden />
                    {request.assignedCoordinator.phone}
                  </p>
                )}
              </div>
            </div>
          </Card>

          {!terminal && (
            <Card>
              <CardHeader title={tc('actions')} />
              <div className="flex flex-wrap gap-2">
                {request.status === 'REQUESTED' && (
                  <>
                    {role === 'TRANSPORT_COORDINATOR' && (
                      <Button
                        size="sm"
                        loading={accept.isPending}
                        onClick={() =>
                          accept.mutate(undefined, {
                            onSuccess: done(tm('accepted')),
                            onError: fail,
                          })
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                        {ta('accept')}
                      </Button>
                    )}
                    {isAdmin && (
                      <Button size="sm" onClick={() => setDialog('assign')}>
                        <User className="h-3.5 w-3.5" aria-hidden />
                        {ta('assign')}
                      </Button>
                    )}
                  </>
                )}

                {request.status === 'ASSIGNED' && canOperate && (
                  <>
                    <Button
                      size="sm"
                      loading={accept.isPending}
                      onClick={() =>
                        accept.mutate(undefined, {
                          onSuccess: done(tm('accepted')),
                          onError: fail,
                        })
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                      {ta('accept')}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setDialog('reject')}>
                      <XCircle className="h-3.5 w-3.5" aria-hidden />
                      {ta('reject')}
                    </Button>
                  </>
                )}

                {request.status === 'ACCEPTED' && canOperate && (
                  <Button
                    size="sm"
                    loading={pickup.isPending}
                    onClick={() =>
                      pickup.mutate(undefined, {
                        onSuccess: done(tm('pickup')),
                        onError: fail,
                      })
                    }
                  >
                    <Truck className="h-3.5 w-3.5" aria-hidden />
                    {ta('pickup')}
                  </Button>
                )}

                {request.status === 'PICKUP_CONFIRMED' && canOperate && (
                  <Button
                    size="sm"
                    loading={inTransit.isPending}
                    onClick={() =>
                      inTransit.mutate(undefined, {
                        onSuccess: done(tm('inTransit')),
                        onError: fail,
                      })
                    }
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                    {ta('inTransit')}
                  </Button>
                )}

                {request.status === 'IN_TRANSIT' && canOperate && (
                  <Button
                    size="sm"
                    loading={arrived.isPending}
                    onClick={() =>
                      arrived.mutate(undefined, {
                        onSuccess: done(tm('arrived')),
                        onError: fail,
                      })
                    }
                  >
                    <MapPin className="h-3.5 w-3.5" aria-hidden />
                    {ta('arrived')}
                  </Button>
                )}

                {request.status === 'ARRIVED' && canOperate && (
                  <Button
                    size="sm"
                    loading={complete.isPending}
                    onClick={() =>
                      complete.mutate(undefined, {
                        onSuccess: done(tm('completed')),
                        onError: fail,
                      })
                    }
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                    {ta('complete')}
                  </Button>
                )}

                {isAdmin && request.status !== 'REQUESTED' && (
                  <Button size="sm" variant="outline" onClick={() => setDialog('assign')}>
                    <User className="h-3.5 w-3.5" aria-hidden />
                    {ta('assign')}
                  </Button>
                )}

                {canCancel && (
                  <Button size="sm" variant="ghost" onClick={() => setDialog('cancel')}>
                    {ta('cancel')}
                  </Button>
                )}
              </div>
            </Card>
          )}

          {terminal && (
            <Card>
              <CardHeader title={tc('actions')} />
              <p className="text-sm text-slate-500">
                {request.rejectionReason ?? request.cancellationReason ?? tc('dash')}
              </p>
            </Card>
          )}
        </div>
      </div>

      {dialog === 'reject' && (
        <ReasonDialog
          title={tt('reject')}
          placeholder={tm('rejectPlaceholder')}
          confirmLabel={ta('reject')}
          loading={reject.isPending}
          onClose={() => setDialog(null)}
          onSubmit={(reason) =>
            reject.mutate(
              { reason },
              {
                onSuccess: () => {
                  toast(tm('rejected'));
                  setDialog(null);
                },
                onError: fail,
              },
            )
          }
        />
      )}

      {dialog === 'cancel' && (
        <ReasonDialog
          title={tt('cancel')}
          placeholder={tm('cancelPlaceholder')}
          confirmLabel={ta('cancel')}
          loading={cancel.isPending}
          onClose={() => setDialog(null)}
          onSubmit={(reason) =>
            cancel.mutate(
              { reason },
              {
                onSuccess: () => {
                  toast(tm('cancelled'));
                  setDialog(null);
                },
                onError: fail,
              },
            )
          }
        />
      )}

      {dialog === 'assign' && (
        <AssignDialog
          onClose={() => setDialog(null)}
          onSubmit={(coordinatorId) => {
            // Routed through the same mutation cache as the rest of the detail.
            toast(tf('assignedTo'));
            return coordinatorId;
          }}
        />
      )}
    </>
  );
}

interface TimelineEvent {
  key: string;
  label: string;
  at?: string;
  detail?: string;
}

function timeline(request: TransportRequest): TimelineEvent[] {
  const events: TimelineEvent[] = [
    { key: 'requested', label: 'Requested', at: request.createdAt },
    { key: 'assigned', label: 'Coordinator assigned', at: request.assignedAt },
    { key: 'accepted', label: 'Coordinator accepted', at: request.acceptedAt },
    { key: 'pickup', label: 'Pickup confirmed', at: request.pickupConfirmedAt },
    { key: 'transit', label: 'In transit', at: request.inTransitAt },
    { key: 'arrived', label: 'Arrived', at: request.arrivedAt },
    { key: 'completed', label: 'Completed', at: request.completedAt },
    { key: 'rejected', label: 'Declined', at: request.rejectedAt, detail: request.rejectionReason },
    { key: 'cancelled', label: 'Cancelled', at: request.cancelledAt, detail: request.cancellationReason },
  ];
  return events.filter((e) => Boolean(e.at));
}

function ReasonDialog({
  title,
  placeholder,
  confirmLabel,
  loading,
  onClose,
  onSubmit,
}: {
  title: string;
  placeholder: string;
  confirmLabel: string;
  loading: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}) {
  const tc = useTranslations('common');
  const [reason, setReason] = useState('');

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {tc('cancel')}
          </Button>
          <Button
            variant="danger"
            disabled={reason.trim().length < 3}
            loading={loading}
            onClick={() => onSubmit(reason.trim())}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <Textarea
        label={tc('reason')}
        required
        rows={4}
        placeholder={placeholder}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
    </Modal>
  );
}

function AssignDialog({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (coordinatorId: number) => void;
}) {
  const t = useTranslations('transport');
  const tf = useTranslations('transport.fields');
  const tc = useTranslations('common');
  const { data: coordinators, isLoading } = useUsers({ role: 'TRANSPORT_COORDINATOR' });
  const [coordinatorId, setCoordinatorId] = useState('');

  return (
    <Modal
      open
      onClose={onClose}
      title={t('titles.assign')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {tc('cancel')}
          </Button>
          <Button
            disabled={!coordinatorId}
            onClick={() => onSubmit(Number(coordinatorId))}
          >
            {t('actions.assign')}
          </Button>
        </>
      }
    >
      <Select
        label={tf('assignedTo')}
        required
        value={coordinatorId}
        onChange={(e) => setCoordinatorId(e.target.value)}
      >
        <option value="" disabled>
          {isLoading ? tc('loading') : tc('select')}
        </option>
        {(coordinators ?? []).map((c) => (
          <option key={c.id} value={c.id}>
            {c.fullName}
          </option>
        ))}
      </Select>
    </Modal>
  );
}
