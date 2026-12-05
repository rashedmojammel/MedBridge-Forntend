'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Ambulance,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  MapPin,
  Phone,
  Send,
  Stethoscope,
  User,
  XCircle,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import PageHeader from '@/components/shared/PageHeader';
import Card, { CardHeader } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Avatar from '@/components/ui/Avatar';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import Modal from '@/components/ui/Modal';
import Alert from '@/components/ui/Alert';
import EmptyState from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import {
  useAcceptReferral,
  useCancelReferral,
  useCompleteReferral,
  useMarkReferralArrived,
  useReferral,
  useReferralUnderCare,
  useRejectReferral,
  useReviewReferral,
} from '@/hooks/useReferrals';
import { useFormat } from '@/hooks/useFormat';
import { apiError } from '@/lib/api';
import type {
  ReferralOutcomeCategory,
  ReferralStatus,
  UserRole,
} from '@/types';

const URGENCY_TONE = {
  ROUTINE: 'gray',
  URGENT: 'orange',
  EMERGENCY: 'red',
} as const;

const PRE_REVIEW: ReferralStatus[] = [
  'SENT',
  'PENDING',
  'ACKNOWLEDGED',
  'UNDER_REVIEW',
];

const CAN_ARRIVE: ReferralStatus[] = [
  'ACCEPTED',
  'AWAITING_TRANSPORT',
  'AWAITING_ARRIVAL',
  'TRANSPORT_ASSIGNED',
  'PICKED_UP',
  'IN_TRANSIT',
];

const TERMINAL: ReferralStatus[] = ['COMPLETED', 'REJECTED', 'CANCELLED', 'EXPIRED'];

const OUTCOME_CATEGORIES: ReferralOutcomeCategory[] = [
  'TREATMENT_PROVIDED',
  'ADMITTED',
  'FURTHER_REFERRAL_REQUIRED',
  'DISCHARGED',
  'TRANSFERRED',
  'UNABLE_TO_COMPLETE',
  'OTHER',
];

type ActionKind = 'accept' | 'reject' | 'arrive' | 'underCare' | 'complete' | 'cancel' | null;

export default function ReferralDetail({
  referralId,
  role,
  backHref,
  recordHref,
}: {
  referralId: number;
  role: UserRole;
  backHref: string;
  recordHref?: string;
}) {
  const t = useTranslations('referrals');
  const tc = useTranslations('common');
  const ts = useTranslations('enums.status');
  const tu = useTranslations('enums.urgency');
  const to = useTranslations('enums.outcomeCategory');
  const f = useFormat();
  const { toast } = useToast();

  const { data: referral, isLoading } = useReferral(referralId);
  const review = useReviewReferral(referralId);
  const accept = useAcceptReferral(referralId);
  const reject = useRejectReferral(referralId);
  const arrive = useMarkReferralArrived(referralId);
  const underCare = useReferralUnderCare(referralId);
  const complete = useCompleteReferral(referralId);
  const cancel = useCancelReferral(referralId);

  const [action, setAction] = useState<ActionKind>(null);

  const canFacility = role === 'FACILITY_COORDINATOR' || role === 'ADMIN';
  const canReferrer = role === 'DOCTOR' || role === 'CHW';
  const isTerminal = referral ? TERMINAL.includes(referral.status) : false;

  if (isLoading) return <ListSkeleton rows={5} />;
  if (!referral) {
    return (
      <Card>
        <EmptyState icon={FileText} title={tc('notFound')} />
      </Card>
    );
  }

  const statusLabel = (s: string) => (ts.has(s) ? ts(s) : s.replace(/_/g, ' '));

  const fail = (e: unknown) => toast(apiError(e, t('actionFailed')), 'error');

  const onReview = () => {
    review.mutate(
      {},
      {
        onSuccess: () => toast(t('reviewed')),
        onError: fail,
      },
    );
  };

  return (
    <>
      <Link
        href={backHref}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t('backToReferrals')}
      </Link>

      <PageHeader
        title={referral.patient?.fullName ?? tc('unknownPatient')}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-mono">{f.digits(referral.patient?.mrn)}</span>
            {referral.referralCode && <span>· {referral.referralCode}</span>}
            <span>· {t('refCode', { code: referral.referralCode ?? `#${referral.id}` })}</span>
          </span>
        }
        action={
          recordHref ? (
            <Link href={recordHref}>
              <Button variant="outline" size="sm">
                <User className="h-4 w-4" aria-hidden />
                {t('viewRecord')}
              </Button>
            </Link>
          ) : undefined
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge tone={URGENCY_TONE[referral.urgency]} dot>
          {tu.has(referral.urgency) ? tu(referral.urgency) : referral.urgency}
        </Badge>
        <StatusBadge status={referral.status} />
        {referral.transportRequired && (
          <Badge tone="purple">
            <Ambulance className="h-3 w-3" aria-hidden />
            {t('transportNeeded')}
          </Badge>
        )}
        {referral.createdAt && (
          <span className="text-xs text-slate-400">
            {t('raised', {
              date: f.date(referral.createdAt),
              ago: f.relative(referral.createdAt),
            })}
          </span>
        )}
      </div>

      {referral.urgency === 'EMERGENCY' && !isTerminal && (
        <Alert tone="danger" title={t('openEmergencyTitle')} className="mb-4">
          {t('directoryHint')}
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader title={t('clinicalSummary')} />
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  {tc('reason')}
                </dt>
                <dd className="mt-0.5 text-slate-700">{referral.reason}</dd>
              </div>
              {referral.clinicalSummary && (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    {t('clinicalSummary')}
                  </dt>
                  <dd className="mt-0.5 whitespace-pre-wrap text-slate-600">
                    {referral.clinicalSummary}
                  </dd>
                </div>
              )}
              {referral.requestedServices?.length ? (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    {t('requestedServices')}
                  </dt>
                  <dd className="mt-1 flex flex-wrap gap-1">
                    {referral.requestedServices.map((s) => (
                      <Badge key={s} tone="gray">
                        {s}
                      </Badge>
                    ))}
                  </dd>
                </div>
              ) : null}
            </dl>
          </Card>

          <Card>
            <CardHeader title={t('timeline')} />
            {referral.history?.length ? (
              <ol className="relative space-y-4 border-l border-slate-200 pl-4">
                {referral.history.map((event) => (
                  <li key={event.id} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-500" />
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={event.toStatus} />
                      <span className="text-xs text-slate-400">
                        {f.dateTime(event.createdAt)}
                      </span>
                    </div>
                    {event.actor?.fullName && (
                      <p className="mt-1 text-xs text-slate-500">
                        {event.actor.fullName}
                        {event.actor.role ? ` · ${event.actor.role.replace(/_/g, ' ').toLowerCase()}` : ''}
                      </p>
                    )}
                    {event.note && <p className="mt-1 text-sm text-slate-600">{event.note}</p>}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-slate-500">{t('noTimeline')}</p>
            )}
          </Card>

          {referral.outcomeRecord && (
            <Card>
              <CardHeader title={t('outcomeRecord')} />
              <dl className="space-y-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="green">{to(referral.outcomeRecord.category)}</Badge>
                  {referral.outcomeRecord.furtherReferralRequired && (
                    <Badge tone="orange">{t('furtherReferral')}</Badge>
                  )}
                </div>
                {referral.outcomeRecord.clinicalSummary && (
                  <dd className="whitespace-pre-wrap text-slate-700">
                    {referral.outcomeRecord.clinicalSummary}
                  </dd>
                )}
                {referral.outcomeRecord.followUpRecommendation && (
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      {t('followUp')}
                    </dt>
                    <dd className="mt-0.5 text-slate-700">
                      {referral.outcomeRecord.followUpRecommendation}
                    </dd>
                  </div>
                )}
                {referral.outcomeRecord.completedAt && (
                  <p className="text-xs text-slate-400">
                    {f.dateTime(referral.outcomeRecord.completedAt)}
                  </p>
                )}
              </dl>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title={t('destination')} />
            <div className="flex items-start gap-2">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900">
                  {referral.destinationFacility?.name ?? referral.facilityName}
                </p>
                <p className="text-xs text-slate-500">
                  {[
                    referral.destinationFacility?.upazila,
                    referral.destinationFacility?.district,
                  ]
                    .filter(Boolean)
                    .join(', ') ||
                    [referral.facilityType, referral.department].filter(Boolean).join(' · ') ||
                    t('noDepartmentGiven')}
                </p>
                {(referral.assignedDepartment || referral.department) && (
                  <p className="mt-1 text-xs text-slate-500">
                    {t('assignedDepartment')}: {referral.assignedDepartment ?? referral.department}
                  </p>
                )}
                {referral.destinationFacility?.phone && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <Phone className="h-3 w-3" aria-hidden />
                    {referral.destinationFacility.phone}
                  </p>
                )}
              </div>
            </div>
            {referral.destinationFacility?.referralInstructions && (
              <p className="mt-3 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">
                {referral.destinationFacility.referralInstructions}
              </p>
            )}
          </Card>

          <Card>
            <CardHeader title={t('referredBy')} />
            <div className="flex items-center gap-2">
              <Avatar name={referral.referredBy?.fullName} size="md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">
                  {referral.referredBy?.fullName ?? '—'}
                </p>
                <p className="text-xs text-slate-500">
                  {referral.referredBy?.role
                    ? referral.referredBy.role.replace(/_/g, ' ').toLowerCase()
                    : ''}
                </p>
              </div>
            </div>
            {referral.sourceFacilityName && (
              <p className="mt-2 text-xs text-slate-500">{referral.sourceFacilityName}</p>
            )}
            {referral.consultation && (
              <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                <Stethoscope className="h-3 w-3" aria-hidden />
                {t('fromConsultation', { id: f.num(referral.consultation.id) })}
              </p>
            )}
          </Card>

          {(referral.acceptedBy ||
            referral.expectedArrivalAt ||
            referral.arrivalInstructions ||
            referral.arrivalConfirmedBy ||
            referral.handoverNotes ||
            referral.rejectionReason ||
            referral.cancelReason) && (
            <Card>
              <CardHeader title={t('timeline')} />
              <dl className="space-y-2 text-sm">
                {referral.acceptedBy && (
                  <div>
                    <dt className="text-xs text-slate-400">{t('acceptedBy')}</dt>
                    <dd className="text-slate-700">{referral.acceptedBy.fullName}</dd>
                  </div>
                )}
                {referral.expectedArrivalAt && (
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <CalendarClock className="h-3.5 w-3.5 text-slate-400" aria-hidden />
                    {t('expectedArrival')}: {f.dateTime(referral.expectedArrivalAt)}
                  </div>
                )}
                {referral.arrivalInstructions && (
                  <div>
                    <dt className="text-xs text-slate-400">{t('arrivalInstructions')}</dt>
                    <dd className="whitespace-pre-wrap text-slate-700">
                      {referral.arrivalInstructions}
                    </dd>
                  </div>
                )}
                {referral.arrivalConfirmedBy && (
                  <div>
                    <dt className="text-xs text-slate-400">{t('arrived')}</dt>
                    <dd className="text-slate-700">{referral.arrivalConfirmedBy.fullName}</dd>
                  </div>
                )}
                {referral.handoverNotes && (
                  <div>
                    <dt className="text-xs text-slate-400">{t('handoverNotes')}</dt>
                    <dd className="whitespace-pre-wrap text-slate-700">
                      {referral.handoverNotes}
                    </dd>
                  </div>
                )}
                {referral.rejectionReason && (
                  <div>
                    <dt className="text-xs text-slate-400">{t('rejectionReason')}</dt>
                    <dd className="text-slate-700">{referral.rejectionReason}</dd>
                  </div>
                )}
                {referral.cancelReason && (
                  <div>
                    <dt className="text-xs text-slate-400">{t('cancelReason')}</dt>
                    <dd className="text-slate-700">{referral.cancelReason}</dd>
                  </div>
                )}
              </dl>
            </Card>
          )}

          {!isTerminal && (
            <Card>
              <CardHeader title={tc('actions')} />
              <div className="flex flex-wrap gap-2">
                {canFacility && PRE_REVIEW.includes(referral.status) && (
                  <>
                    {['SENT', 'PENDING', 'ACKNOWLEDGED'].includes(referral.status) && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={review.isPending}
                        onClick={onReview}
                      >
                        <MapPin className="h-3.5 w-3.5" aria-hidden />
                        {t('review')}
                      </Button>
                    )}
                    <Button size="sm" onClick={() => setAction('accept')}>
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                      {t('accept')}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => setAction('reject')}
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden />
                      {t('reject')}
                    </Button>
                  </>
                )}

                {canFacility && CAN_ARRIVE.includes(referral.status) && (
                  <Button size="sm" onClick={() => setAction('arrive')}>
                    <MapPin className="h-3.5 w-3.5" aria-hidden />
                    {t('markArrived')}
                  </Button>
                )}

                {canFacility && referral.status === 'ARRIVED' && (
                  <Button size="sm" variant="outline" onClick={() => setAction('underCare')}>
                    <Stethoscope className="h-3.5 w-3.5" aria-hidden />
                    {t('underCare')}
                  </Button>
                )}

                {canFacility && ['ARRIVED', 'UNDER_CARE'].includes(referral.status) && (
                  <Button size="sm" onClick={() => setAction('complete')}>
                    <ClipboardList className="h-3.5 w-3.5" aria-hidden />
                    {t('complete')}
                  </Button>
                )}

                {(canReferrer || role === 'ADMIN') && (
                  <Button size="sm" variant="ghost" onClick={() => setAction('cancel')}>
                    {t('cancelReferral')}
                  </Button>
                )}
              </div>
              {canFacility && referral.transportRequired && !isTerminal && (
                <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-500">
                  <Ambulance className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                  {t('transportLinked')}
                </p>
              )}
            </Card>
          )}
        </div>
      </div>

      {action === 'accept' && (
        <AcceptModal
          onClose={() => setAction(null)}
          loading={accept.isPending}
          onSubmit={(payload) =>
            accept.mutate(payload, {
              onSuccess: () => {
                toast(t('accepted'));
                setAction(null);
              },
              onError: fail,
            })
          }
        />
      )}

      {action === 'reject' && (
        <ReasonModal
          title={t('rejectTitle')}
          placeholder={t('rejectPlaceholder')}
          confirmLabel={t('reject')}
          loading={reject.isPending}
          onClose={() => setAction(null)}
          onSubmit={(reason) =>
            reject.mutate(
              { reason },
              {
                onSuccess: () => {
                  toast(t('rejected'));
                  setAction(null);
                },
                onError: fail,
              },
            )
          }
        />
      )}

      {action === 'cancel' && (
        <ReasonModal
          title={t('cancelTitle')}
          placeholder={t('cancelPlaceholder')}
          confirmLabel={t('cancelReferral')}
          loading={cancel.isPending}
          onClose={() => setAction(null)}
          onSubmit={(reason) =>
            cancel.mutate(
              { reason },
              {
                onSuccess: () => {
                  toast(t('cancelled'));
                  setAction(null);
                },
                onError: fail,
              },
            )
          }
        />
      )}

      {action === 'arrive' && (
        <ArriveModal
          loading={arrive.isPending}
          onClose={() => setAction(null)}
          onSubmit={(payload) =>
            arrive.mutate(payload, {
              onSuccess: () => {
                toast(t('arrived'));
                setAction(null);
              },
              onError: fail,
            })
          }
        />
      )}

      {action === 'underCare' && (
        <UnderCareModal
          loading={underCare.isPending}
          onClose={() => setAction(null)}
          onSubmit={(payload) =>
            underCare.mutate(payload, {
              onSuccess: () => {
                toast(t('underCareDone'));
                setAction(null);
              },
              onError: fail,
            })
          }
        />
      )}

      {action === 'complete' && (
        <CompleteModal
          loading={complete.isPending}
          onClose={() => setAction(null)}
          onSubmit={(payload) =>
            complete.mutate(payload, {
              onSuccess: () => {
                toast(t('completed'));
                setAction(null);
              },
              onError: fail,
            })
          }
        />
      )}

      {statusLabel(referral.status) !== ts(referral.status) && (
        <p className="sr-only">{statusLabel(referral.status)}</p>
      )}
    </>
  );
}

function AcceptModal({
  onClose,
  onSubmit,
  loading,
}: {
  onClose: () => void;
  loading: boolean;
  onSubmit: (payload: {
    department?: string;
    assignedClinicianId?: number;
    expectedArrivalAt?: string;
    arrivalInstructions?: string;
    note?: string;
  }) => void;
}) {
  const t = useTranslations('referrals');
  const tc = useTranslations('common');
  const [department, setDepartment] = useState('');
  const [clinicianId, setClinicianId] = useState('');
  const [expected, setExpected] = useState('');
  const [instructions, setInstructions] = useState('');
  const [note, setNote] = useState('');

  const submit = () => {
    onSubmit({
      ...(department.trim() ? { department: department.trim() } : {}),
      ...(clinicianId.trim() ? { assignedClinicianId: Number(clinicianId) } : {}),
      ...(expected ? { expectedArrivalAt: new Date(expected).toISOString() } : {}),
      ...(instructions.trim() ? { arrivalInstructions: instructions.trim() } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t('acceptTitle')}
      width="max-w-lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {tc('cancel')}
          </Button>
          <Button onClick={submit} loading={loading}>
            {t('accept')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t('department')}
            placeholder={t('departmentPlaceholder')}
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          />
          <Input
            label={t('clinicianId')}
            hint={t('clinicianIdHint')}
            inputMode="numeric"
            value={clinicianId}
            onChange={(e) => setClinicianId(e.target.value)}
          />
        </div>
        <Input
          label={t('expectedArrival')}
          type="datetime-local"
          value={expected}
          onChange={(e) => setExpected(e.target.value)}
        />
        <Textarea
          label={t('arrivalInstructions')}
          rows={3}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
        />
        <Textarea
          label={t('note')}
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
    </Modal>
  );
}

function ReasonModal({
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

function ArriveModal({
  loading,
  onClose,
  onSubmit,
}: {
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: { handoverNotes?: string; note?: string }) => void;
}) {
  const t = useTranslations('referrals');
  const tc = useTranslations('common');
  const [handover, setHandover] = useState('');
  const [note, setNote] = useState('');

  return (
    <Modal
      open
      onClose={onClose}
      title={t('arriveTitle')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {tc('cancel')}
          </Button>
          <Button
            loading={loading}
            onClick={() =>
              onSubmit({
                ...(handover.trim() ? { handoverNotes: handover.trim() } : {}),
                ...(note.trim() ? { note: note.trim() } : {}),
              })
            }
          >
            {t('markArrived')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Textarea
          label={t('handoverNotes')}
          rows={3}
          value={handover}
          onChange={(e) => setHandover(e.target.value)}
        />
        <Textarea
          label={t('note')}
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
    </Modal>
  );
}

function UnderCareModal({
  loading,
  onClose,
  onSubmit,
}: {
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: { department?: string; assignedClinicianId?: number; note?: string }) => void;
}) {
  const t = useTranslations('referrals');
  const tc = useTranslations('common');
  const [department, setDepartment] = useState('');
  const [clinicianId, setClinicianId] = useState('');
  const [note, setNote] = useState('');

  return (
    <Modal
      open
      onClose={onClose}
      title={t('underCareTitle')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {tc('cancel')}
          </Button>
          <Button
            loading={loading}
            onClick={() =>
              onSubmit({
                ...(department.trim() ? { department: department.trim() } : {}),
                ...(clinicianId.trim() ? { assignedClinicianId: Number(clinicianId) } : {}),
                ...(note.trim() ? { note: note.trim() } : {}),
              })
            }
          >
            {t('underCare')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t('department')}
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          />
          <Input
            label={t('clinicianId')}
            hint={t('clinicianIdHint')}
            inputMode="numeric"
            value={clinicianId}
            onChange={(e) => setClinicianId(e.target.value)}
          />
        </div>
        <Textarea
          label={t('note')}
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
    </Modal>
  );
}

function CompleteModal({
  loading,
  onClose,
  onSubmit,
}: {
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    category: ReferralOutcomeCategory;
    clinicalSummary?: string;
    followUpRecommendation?: string;
    furtherReferralRequired?: boolean;
    receivingClinicianId?: number;
    department?: string;
  }) => void;
}) {
  const t = useTranslations('referrals');
  const tc = useTranslations('common');
  const to = useTranslations('enums.outcomeCategory');
  const [category, setCategory] = useState<ReferralOutcomeCategory>('TREATMENT_PROVIDED');
  const [summary, setSummary] = useState('');
  const [followUp, setFollowUp] = useState('');
  const [further, setFurther] = useState(false);
  const [clinicianId, setClinicianId] = useState('');
  const [department, setDepartment] = useState('');

  return (
    <Modal
      open
      onClose={onClose}
      title={t('completeTitle')}
      width="max-w-lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {tc('cancel')}
          </Button>
          <Button
            loading={loading}
            onClick={() =>
              onSubmit({
                category,
                ...(summary.trim() ? { clinicalSummary: summary.trim() } : {}),
                ...(followUp.trim() ? { followUpRecommendation: followUp.trim() } : {}),
                furtherReferralRequired: further,
                ...(clinicianId.trim() ? { receivingClinicianId: Number(clinicianId) } : {}),
                ...(department.trim() ? { department: department.trim() } : {}),
              })
            }
          >
            {t('complete')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Select
          label={t('outcomeCategory')}
          required
          value={category}
          onChange={(e) => setCategory(e.target.value as ReferralOutcomeCategory)}
        >
          {OUTCOME_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {to(c)}
            </option>
          ))}
        </Select>
        <Textarea
          label={t('clinicalSummary')}
          rows={4}
          placeholder={t('outcomePlaceholder')}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
        <Textarea
          label={t('followUp')}
          rows={2}
          value={followUp}
          onChange={(e) => setFollowUp(e.target.value)}
        />
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={further}
            onChange={(e) => setFurther(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          {t('furtherReferral')}
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t('clinicianId')}
            hint={t('clinicianIdHint')}
            inputMode="numeric"
            value={clinicianId}
            onChange={(e) => setClinicianId(e.target.value)}
          />
          <Input
            label={t('department')}
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
}
