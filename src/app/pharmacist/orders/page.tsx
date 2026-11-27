'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { PackageSearch, PackageCheck } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAllOrders, useFulfillOrder } from '@/hooks/useOrders';
import { useFormat } from '@/hooks/useFormat';
import { apiError } from '@/lib/api';
import type { OrderStatus } from '@/types';

const STATUS_TABS: { value: OrderStatus | 'ALL'; key: string }[] = [
  { value: 'ALL', key: 'all' },
  { value: 'PAID', key: 'paid' },
  { value: 'PENDING', key: 'pending' },
  { value: 'FAILED', key: 'failed' },
  { value: 'CANCELLED', key: 'cancelled' },
];

const STATUS_TONE: Record<OrderStatus, 'green' | 'red' | 'gray' | 'orange'> = {
  PAID: 'green',
  FAILED: 'red',
  CANCELLED: 'gray',
  PENDING: 'orange',
};

export default function PharmacistOrdersPage() {
  const t = useTranslations('pharmacistOrders');
  const tc = useTranslations('common');
  const f = useFormat();
  const { toast } = useToast();
  const [tab, setTab] = useState<OrderStatus | 'ALL'>('PAID');

  const { data: orders, isLoading } = useAllOrders(tab === 'ALL' ? undefined : tab);
  const fulfillOrder = useFulfillOrder();

  const formatPrice = (price: number) => (f.currency ? f.currency(price) : `৳${price.toFixed(2)}`);

  const handleFulfill = (orderId: number) => {
    fulfillOrder.mutate(orderId, {
      onSuccess: () => toast(t('fulfilled')),
      onError: (err) => toast(apiError(err, t('fulfillFailed')), 'error'),
    });
  };

  return (
    <>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />

      <div className="mb-4 flex flex-wrap gap-2">
        {STATUS_TABS.map((tab_) => (
          <button
            key={tab_.value}
            onClick={() => setTab(tab_.value)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              tab === tab_.value
                ? 'bg-blue-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-400 hover:text-blue-600'
            }`}
          >
            {t(`tabs.${tab_.key}`)}
          </button>
        ))}
      </div>

      <Card padded={false} className="overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : !orders?.length ? (
          <EmptyState icon={PackageSearch} title={t('emptyTitle')} description={t('emptyBody')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 text-left">
                  {[t('thPatient'), t('thItems'), t('thTotal'), t('thStatus'), t('thFulfillment'), tc('actions')].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-slate-100 transition-colors hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-slate-900">{o.patient?.fullName}</p>
                      <p className="text-xs text-slate-400">{o.patient?.mrn}</p>
                      {o.patient?.phone && <p className="text-xs text-slate-400">{o.patient.phone}</p>}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {o.items?.length ? (
                        <ul className="space-y-0.5">
                          {o.items.map((item) => (
                            <li key={item.id}>
                              {item.medicine.brandName}
                              <span className="text-slate-400"> × {item.quantity}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-xs text-slate-400">{tc('dash')}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-slate-900">
                      {formatPrice(Number(o.totalAmount))}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[o.status]}>{t(`status.${o.status}`)}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      {o.status !== 'PAID' ? (
                        <span className="text-xs text-slate-400">{tc('dash')}</span>
                      ) : o.fulfillmentStatus === 'FULFILLED' ? (
                        <Badge tone="green">
                          <PackageCheck className="mr-1 inline h-3 w-3" aria-hidden />
                          {t('fulfillmentDone')}
                        </Badge>
                      ) : (
                        <Badge tone="orange">{t('fulfillmentPending')}</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {o.status === 'PAID' && o.fulfillmentStatus !== 'FULFILLED' && (
                        <Button
                          size="sm"
                          onClick={() => handleFulfill(o.id)}
                          loading={fulfillOrder.isPending}
                        >
                          {t('markFulfilled')}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}