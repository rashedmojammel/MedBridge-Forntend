'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api, { unwrap } from '@/lib/api';
import type {
  Facility,
  FacilityService,
  FacilityType,
  Paginated,
} from '@/types';

export interface FacilityFilters {
  search?: string;
  district?: string;
  type?: FacilityType;
  emergency?: string;
  accepting?: string;
  page?: number;
  limit?: number;
}

export function useFacilities(filters?: FacilityFilters) {
  return useQuery({
    queryKey: ['facilities', filters ?? {}],
    queryFn: async () =>
      unwrap<Paginated<Facility>>(await api.get('/facilities', { params: filters })),
  });
}

export function useFacility(id?: number | string) {
  return useQuery({
    queryKey: ['facilities', id],
    queryFn: async () => unwrap<Facility>(await api.get(`/facilities/${id}`)),
    enabled: Boolean(id),
  });
}

export function useCreateFacility() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<Facility> & {
      services?: Partial<FacilityService>[];
    }) => unwrap<Facility>(await api.post('/facilities', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['facilities'] }),
  });
}

export function useUpdateFacility() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: Partial<Facility> & { id: number; services?: Partial<FacilityService>[] }) =>
      unwrap<Facility>(await api.patch(`/facilities/${id}`, payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['facilities'] }),
  });
}

export function useDeactivateFacility() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) =>
      unwrap<Facility>(await api.delete(`/facilities/${id}`)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['facilities'] }),
  });
}
