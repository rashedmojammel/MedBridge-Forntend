import api, { unwrap } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Order, OrderStatus, CreateOrderResult } from '@/types';

export type { Order, OrderStatus, OrderItem, CreateOrderResult } from '@/types';

export interface OrderItemInput {
  medicineId: number;
  quantity: number;
}

export function useMyOrders() {
  return useQuery<Order[]>({
    queryKey: ['orders', 'mine'],
    queryFn: async () => unwrap<Order[]>(await api.get('/orders')),
  });
}

export function useAllOrders(status?: OrderStatus) {
  return useQuery<Order[]>({
    queryKey: ['orders', 'all', status],
    queryFn: async () =>
      unwrap<Order[]>(await api.get('/orders/all', { params: { status } })),
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (items: OrderItemInput[]) => {
      return unwrap<CreateOrderResult>(await api.post('/orders', { items }));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders', 'mine'] });
    },
  });
}

/** Pharmacist marks a paid order as fulfilled (physically handed over). */
export function useFulfillOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orderId: number) => {
      return unwrap<Order>(await api.patch(`/orders/${orderId}/fulfill`));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders', 'all'] });
    },
  });
}