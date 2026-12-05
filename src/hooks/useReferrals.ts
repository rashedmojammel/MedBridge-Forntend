'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api, { unwrap } from '@/lib/api';
import type {
  Paginated,
  Referral,
  ReferralOutcomeCategory,
  ReferralStatus,
  ReferralUrgency,
} from '@/types';

export interface ReferralFilters {
  status?: string;
  urgency?: ReferralUrgency;
  search?: string;
  destinationFacilityId?: number;
  patientId?: number;
  page?: number;
  limit?: number;
}

function normalise(filters?: ReferralStatus | ReferralFilters): ReferralFilters {
  if (!filters) return {};
  return typeof filters === 'string' ? { status: filters } : filters;
}

export function useReferrals(filters?: ReferralStatus | ReferralFilters) {
  const params = normalise(filters);
  return useQuery({
    queryKey: ['referrals', params],
    queryFn: async () =>
      unwrap<Paginated<Referral>>(await api.get('/referrals', { params })),
  });
}

export function useReferral(id?: number | string) {
  return useQuery({
    queryKey: ['referrals', 'detail', id],
    queryFn: async () => unwrap<Referral>(await api.get(`/referrals/${id}`)),
    enabled: Boolean(id),
  });
}

/** Retained as a plain array for the patient-record timeline. */
export function usePatientReferrals(patientId?: number | string) {
  return useQuery({
    queryKey: ['referrals', 'patient', patientId],
    queryFn: async () =>
      unwrap<Referral[]>(await api.get(`/referrals/patient/${patientId}`)),
    enabled: Boolean(patientId),
  });
}

export interface CreateReferralInput {
  patientId: number;
  consultationId?: number;
  destinationFacilityId?: number;
  facilityName?: string;
  facilityType?: string;
  sourceFacilityName?: string;
  department?: string;
  specialty?: string;
  reason: string;
  clinicalSummary?: string;
  urgency: ReferralUrgency;
  requestedServices?: string[];
  transportRequired?: boolean;
}

export function useCreateReferral() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateReferralInput) =>
      unwrap<Referral>(await api.post('/referrals', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['referrals'] }),
  });
}

export function useUpdateReferral() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: {
      id: number;
      status?: ReferralStatus;
      outcome?: string;
    }) => unwrap<Referral>(await api.patch(`/referrals/${id}`, payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['referrals'] }),
  });
}

function useReferralAction<TInput = void>(
  id: number,
  path: string,
  method: 'post' | 'patch' = 'patch',
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload?: TInput) =>
      unwrap<Referral>(
        await (method === 'post'
          ? api.post(`/referrals/${id}/${path}`, payload ?? {})
          : api.patch(`/referrals/${id}/${path}`, payload ?? {})),
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['referrals'] });
      qc.invalidateQueries({ queryKey: ['transports'] });
    },
  });
}

export function useReviewReferral(id: number) {
  return useReferralAction<{ note?: string }>(id, 'review');
}

export function useAcceptReferral(id: number) {
  return useReferralAction<{
    department?: string;
    assignedClinicianId?: number;
    expectedArrivalAt?: string;
    arrivalInstructions?: string;
    note?: string;
  }>(id, 'accept');
}

export function useRejectReferral(id: number) {
  return useReferralAction<{ reason: string }>(id, 'reject');
}

export function useMarkReferralArrived(id: number) {
  return useReferralAction<{ handoverNotes?: string; note?: string }>(id, 'arrive');
}

export function useReferralUnderCare(id: number) {
  return useReferralAction<{
    department?: string;
    assignedClinicianId?: number;
    note?: string;
  }>(id, 'under-care');
}

export function useCompleteReferral(id: number) {
  return useReferralAction<{
    category: ReferralOutcomeCategory;
    clinicalSummary?: string;
    followUpRecommendation?: string;
    furtherReferralRequired?: boolean;
    receivingClinicianId?: number;
    department?: string;
  }>(id, 'complete');
}

export function useCancelReferral(id: number) {
  return useReferralAction<{ reason: string }>(id, 'cancel');
}
