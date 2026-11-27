'use client';

import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { PackageSearch } from 'lucide-react';

import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Alert from '@/components/ui/Alert';
import EmptyState from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';

import { useMyOrders } from '@/hooks/useOrders';
import { useFormat } from '@/hooks/useFormat';


type BadgeTone = 'green' | 'red' | 'gray' | 'blue';
type AlertTone = 'success' | 'danger' | 'warning';
type PaymentResult = 'success' | 'failed' | 'cancelled';

const STATUS_TONE: Record<string, BadgeTone> = {
  PAID: 'green',
  FAILED: 'red',
  CANCELLED: 'gray',
  PENDING: 'blue',
};

const BANNERS: Record<PaymentResult, { tone: AlertTone; messageKey: string }> = {
  success: { tone: 'success', messageKey: 'bannerSuccess' },
  failed: { tone: 'danger', messageKey: 'bannerFailed' },
  cancelled: { tone: 'warning', messageKey: 'bannerCancelled' },
};

const isPaymentResult = (value: string | null): value is PaymentResult =>
  value !== null && value in BANNERS;

const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
};

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function OrdersPage() {
  const t = useTranslations('orders');
  const f = useFormat();
  const searchParams = useSearchParams();
  const { data: orders, isLoading } = useMyOrders();

  // Derived directly from the URL, so no effect or extra state is needed.
  const banner = useMemo(() => {
    const status = searchParams.get('status');
    return isPaymentResult(status) ? BANNERS[status] : null;
  }, [searchParams]);

  return (
    <div className="w-full px-4 py-6 lg:px-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {t('title')}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
      </header>

      {banner && (
        <Alert className="mt-4" tone={banner.tone} role="status">
          {t(banner.messageKey)}
        </Alert>
      )}

      <section className="mt-4" aria-label={t('title')}>
        {isLoading ? (
          <ListSkeleton rows={4} />
        ) : !orders?.length ? (
          <EmptyState
            icon={PackageSearch}
            title={t('emptyTitle')}
            description={t('emptyBody')}
          />
        ) : (
          <ul className="space-y-3">
            {orders.map((order) => (
              <li key={order.id}>
                <Card className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">
                      {t('orderNumber', { id: order.id })}
                    </p>
                    <time
                      dateTime={order.createdAt}
                      className="text-xs text-slate-500"
                    >
                      {new Date(order.createdAt).toLocaleDateString(
                        undefined,
                        DATE_FORMAT,
                      )}
                    </time>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <p className="font-semibold tabular-nums text-slate-900">
                      ৳{f.num(Number(order.totalAmount))}
                    </p>
                    <Badge tone={STATUS_TONE[order.status] ?? 'gray'}>
                      {order.status}
                    </Badge>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}