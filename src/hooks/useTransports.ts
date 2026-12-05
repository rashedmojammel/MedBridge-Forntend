'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api, { unwrap } from '@/lib/api';
import type {
  Paginated,
  TransportPriority,
  TransportRequest,
  TransportStatus,
  TransportType,
} from '@/types';

export interface TransportFilters {
  status?: string;
  priority?: TransportPriority;
  search?: string;
  mine?: string;
  page?: number;
  limit?: number;
}

export function useTransports(filters?: TransportFilters) {
  return useQuery({
    queryKey: ['transports', filters ?? {}],
    queryFn: async () =>
      unwrap<Paginated<TransportRequest>>(await api.get('/transports', { params: filters })),
  });
}

export function useTransport(id?: number | string) {
  return useQuery({
    queryKey: ['transports', 'detail', id],
    queryFn: async () => unwrap<TransportRequest>(await api.get(`/transports/${id}`)),
    enabled: Boolean(id),
  });
}

export function useCreateTransport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      referralId: number;
      pickupLocation: string;
      pickupArea?: string;
      priority?: TransportPriority;
      transportType?: TransportType;
      specialInstructions?: string;
    }) => unwrap<TransportRequest>(await api.post('/transports', payload)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transports'] });
      qc.invalidateQueries({ queryKey: ['referrals'] });
    },
  });
}

function useTransportAction<TInput = void>(id: number, path: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload?: TInput) =>
      unwrap<TransportRequest>(await api.patch(`/transports/${id}/${path}`, payload ?? {})),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transports'] });
      qc.invalidateQueries({ queryKey: ['referrals'] });
    },
  });
}

export function useAssignTransport(id: number) {
  return useTransportAction<{ coordinatorId: number }>(id, 'assign');
}

export function useAcceptTransport(id: number) {
  return useTransportAction(id, 'accept');
}

export function useRejectTransport(id: number) {
  return useTransportAction<{ reason: string }>(id, 'reject');
}

export function useTransportPickup(id: number) {
  return useTransportAction(id, 'pickup');
}

export function useTransportInTransit(id: number) {
  return useTransportAction(id, 'in-transit');
}

export function useTransportArrived(id: number) {
  return useTransportAction(id, 'arrived');
}

export function useTransportComplete(id: number) {
  return useTransportAction(id, 'complete');
}

export function useCancelTransport(id: number) {
  return useTransportAction<{ reason: string }>(id, 'cancel');
}
