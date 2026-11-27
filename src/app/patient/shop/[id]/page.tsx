'use client';

import { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingCart,
  PackageSearch,
  Pill,
  Syringe,
  Droplets,
  FlaskConical,
} from 'lucide-react';

import { useTranslations } from 'next-intl';

import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';

import { useMedicine } from '@/hooks/useShop';
import { useCreateOrder } from '@/hooks/useOrders';
import { useFormat } from '@/hooks/useFormat';
import { fileUrl } from '@/lib/utils';

const formStyle = (dosageForm?: string) => {
  switch (dosageForm) {
    case 'TABLET':
      return {
        icon: Pill,
        gradient: 'from-blue-500 to-blue-700',
      };

    case 'SYRUP':
      return {
        icon: FlaskConical,
        gradient: 'from-purple-500 to-purple-700',
      };

    case 'INJECTION':
      return {
        icon: Syringe,
        gradient: 'from-red-500 to-red-700',
      };

    case 'DROPS':
      return {
        icon: Droplets,
        gradient: 'from-cyan-500 to-cyan-700',
      };

    default:
      return {
        icon: Pill,
        gradient: 'from-slate-500 to-slate-700',
      };
  }
};

export default function MedicineDetailPage() {
  const t = useTranslations('shop');
  const f = useFormat();
  const params = useParams();
  const router = useRouter();

  const id = Number(params.id);

  const { data: medicine, isLoading, isError } = useMedicine(id);

  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const createOrder = useCreateOrder();

  const { icon: FormIcon, gradient } = formStyle(medicine?.dosageForm);

  const formatPrice = (price: number) => f.currency(price);

  const lineTotal = useMemo(
    () => (medicine ? Number(medicine.price) * quantity : 0),
    [medicine, quantity],
  );

  const changeQty = (delta: number) =>
    setQuantity((q) => Math.max(1, q + delta));

  const handleBuyNow = async () => {
    if (!medicine) return;
    setError(null);

    try {
      const result = await createOrder.mutateAsync([
        { medicineId: medicine.id, quantity },
      ]);

      window.location.href = result.gatewayUrl;
    } catch (err: any) {
      setError(err?.response?.data?.message ?? t('checkoutFailed'));
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
        <div className="mt-4 h-6 w-1/2 animate-pulse rounded bg-slate-100" />
        <div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-slate-100" />
      </div>
    );
  }

  if (isError || !medicine) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <EmptyState
          icon={PackageSearch}
          title={t('noneTitle')}
          description={t('noneBody')}
        />
      </div>
    );
  }

  const imageUrl = medicine.imageUrl ? fileUrl(medicine.imageUrl) : undefined;
  const showImage = imageUrl && failedImage !== imageUrl;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <button
        onClick={() => router.back()}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-blue-600"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t('back')}
      </button>

      <div className="grid gap-8 md:grid-cols-2">
        <Card className="overflow-hidden p-0">
          <div className="flex h-48 items-center justify-center overflow-hidden bg-slate-100">
            {showImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt={medicine.brandName}
                className="h-full w-full object-cover"
                onError={() => setFailedImage(imageUrl ?? null)}
              />
            ) : (
              <div
                className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${gradient}`}
              >
                <FormIcon
                  className="h-16 w-16 text-white/90"
                  strokeWidth={1.5}
                  aria-hidden
                />
              </div>
            )}
          </div>
        </Card>

        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-xl font-semibold text-slate-900">
                {medicine.brandName}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                {medicine.genericName} · {medicine.strength}
              </p>
            </div>

            <Badge tone={medicine.isAvailable ? 'green' : 'red'}>
              {medicine.isAvailable ? t('available') : t('unavailable')}
            </Badge>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone="gray">{t(`forms.${medicine.dosageForm}`)}</Badge>
            {medicine.manufacturer && (
              <Badge tone="gray">{medicine.manufacturer}</Badge>
            )}
          </div>

          {medicine.description && (
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              {medicine.description}
            </p>
          )}

          {Number(medicine.price) > 0 && (
            <p className="mt-6 text-2xl font-semibold text-slate-900">
              {formatPrice(Number(medicine.price))}
            </p>
          )}

          {medicine.isAvailable && Number(medicine.price) > 0 && (
            <Card className="mt-6">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">
                  {t('quantity')}
                </span>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => changeQty(-1)}
                    disabled={quantity <= 1}
                    className="rounded-full border border-slate-200 p-1 text-slate-600 hover:border-blue-400 hover:text-blue-600 disabled:opacity-40"
                    aria-label={t('decreaseQuantity')}
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden />
                  </button>

                  <span className="w-6 text-center text-sm font-medium text-slate-900">
                    {quantity}
                  </span>

                  <button
                    onClick={() => changeQty(1)}
                    className="rounded-full border border-slate-200 p-1 text-slate-600 hover:border-blue-400 hover:text-blue-600"
                    aria-label={t('increaseQuantity')}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                <span className="text-slate-500">
                  {t('estimatedTotal')}
                </span>
                <span className="font-semibold text-slate-900">
                  {formatPrice(lineTotal)}
                </span>
              </div>

              <p className="mt-1 text-xs text-slate-400">
                {t('finalPriceNote')}
              </p>

              {error && (
                <p className="mt-2 text-xs text-red-600">{error}</p>
              )}

              <Button
                fullWidth
                className="mt-4"
                onClick={handleBuyNow}
                disabled={createOrder.isPending}
              >
                <span className="inline-flex items-center justify-center gap-1.5">
                  <ShoppingCart className="h-4 w-4" aria-hidden />
                  {createOrder.isPending ? t('processing') : t('buyNow')}
                </span>
              </Button>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}