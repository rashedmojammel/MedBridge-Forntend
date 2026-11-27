'use client';

import { memo, useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingCart,
  Trash2,
  Minus,
  Plus,
  PackageSearch,
  Pill,
  Syringe,
  Droplets,
  FlaskConical,
  type LucideIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

import SearchBar from '@/components/shared/SearchBar';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';

import { useMedicineCatalogue, CatalogueMedicine } from '@/hooks/useShop';
import { useCreateOrder } from '@/hooks/useOrders';
import { useDebounce } from '@/hooks/useDebounce';
import { useFormat } from '@/hooks/useFormat';
import { fileUrl } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/*  Types & constants                                                         */
/* -------------------------------------------------------------------------- */

interface CartLine {
  medicine: CatalogueMedicine;
  quantity: number;
}

type PriceFormatter = (value: number) => string;

const ALL_FORMS = 'All';
const DOSAGE_FORMS = [ALL_FORMS, 'TABLET', 'SYRUP', 'INJECTION', 'DROPS'] as const;

const FORM_STYLES: Record<string, { icon: LucideIcon; gradient: string }> = {
  TABLET: { icon: Pill, gradient: 'from-blue-500 to-blue-700' },
  SYRUP: { icon: FlaskConical, gradient: 'from-purple-500 to-purple-700' },
  INJECTION: { icon: Syringe, gradient: 'from-red-500 to-red-700' },
  DROPS: { icon: Droplets, gradient: 'from-cyan-500 to-cyan-700' },
};

const DEFAULT_FORM_STYLE = { icon: Pill, gradient: 'from-slate-500 to-slate-700' };

const getFormStyle = (dosageForm?: string) =>
  (dosageForm && FORM_STYLES[dosageForm]) || DEFAULT_FORM_STYLE;

const isPurchasable = (m: CatalogueMedicine) =>
  m.isAvailable && Number(m.price) > 0;

const getErrorMessage = (err: unknown, fallback: string): string => {
  const message = (err as { response?: { data?: { message?: unknown } } })
    ?.response?.data?.message;
  return typeof message === 'string' && message ? message : fallback;
};

/* -------------------------------------------------------------------------- */
/*  Cart state                                                                */
/* -------------------------------------------------------------------------- */

function useCart() {
  const [lines, setLines] = useState<CartLine[]>([]);

  const add = useCallback((medicine: CatalogueMedicine) => {
    setLines((prev) =>
      prev.some((l) => l.medicine.id === medicine.id)
        ? prev.map((l) =>
            l.medicine.id === medicine.id
              ? { ...l, quantity: l.quantity + 1 }
              : l,
          )
        : [...prev, { medicine, quantity: 1 }],
    );
  }, []);

  const changeQuantity = useCallback((medicineId: number, delta: number) => {
    setLines((prev) =>
      prev
        .map((l) =>
          l.medicine.id === medicineId
            ? { ...l, quantity: l.quantity + delta }
            : l,
        )
        .filter((l) => l.quantity > 0),
    );
  }, []);

  const remove = useCallback((medicineId: number) => {
    setLines((prev) => prev.filter((l) => l.medicine.id !== medicineId));
  }, []);

  // Display-only estimate. The authoritative total is calculated server-side
  // from current prices at checkout and is never trusted from the client.
  const estimatedTotal = useMemo(
    () => lines.reduce((sum, l) => sum + Number(l.medicine.price) * l.quantity, 0),
    [lines],
  );

  const quantities = useMemo(
    () => new Map(lines.map((l) => [l.medicine.id, l.quantity])),
    [lines],
  );

  return { lines, add, changeQuantity, remove, estimatedTotal, quantities };
}

/* -------------------------------------------------------------------------- */
/*  Subcomponents                                                             */
/* -------------------------------------------------------------------------- */

function DosageFormFilter({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (form: string) => void;
  label: (form: string) => string;
}) {
  return (
    <div className="mt-2 flex flex-wrap gap-2" role="group">
      {DOSAGE_FORMS.map((form) => {
        const active = value === form;
        return (
          <button
            key={form}
            type="button"
            onClick={() => onChange(form)}
            aria-pressed={active}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
              active
                ? 'bg-blue-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-400 hover:text-blue-600'
            }`}
          >
            {label(form)}
          </button>
        );
      })}
    </div>
  );
}

const MedicineCard = memo(function MedicineCard({
  medicine: m,
  inCartQuantity,
  onAdd,
  formatPrice,
}: {
  medicine: CatalogueMedicine;
  inCartQuantity: number;
  onAdd: (medicine: CatalogueMedicine) => void;
  formatPrice: PriceFormatter;
}) {
  const t = useTranslations('shop');
  const { icon: FormIcon, gradient } = getFormStyle(m.dosageForm);
  const showPrice = Number(m.price) > 0;
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const imageUrl = m.imageUrl ? fileUrl(m.imageUrl) : undefined;
  const showImage = imageUrl && failedImage !== imageUrl;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow focus-within:ring-2 focus-within:ring-blue-500 hover:border-blue-300 hover:shadow-md">
      <div className="h-32 overflow-hidden bg-slate-100">
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
            onError={() => setFailedImage(imageUrl ?? null)}
          />
        ) : (
          <div
            className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${gradient}`}
          >
            <FormIcon
              className="h-10 w-10 text-white/90"
              strokeWidth={1.5}
              aria-hidden
            />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="truncate text-sm font-medium text-slate-900">
          {/* Stretched link: the whole card is clickable without nesting
              the "Add to cart" button inside an anchor. */}
          <Link
            href={`/patient/shop/${m.id}`}
            className="after:absolute after:inset-0 focus:outline-none"
          >
            {m.brandName}
          </Link>
        </h3>

        <p className="mt-0.5 truncate text-xs text-slate-500">
          {[m.genericName, m.strength].filter(Boolean).join(' · ')}
        </p>

        <div className="mt-1.5 flex items-center gap-2">
          <Badge tone={m.isAvailable ? 'green' : 'red'}>
            {m.isAvailable ? t('available') : t('unavailable')}
          </Badge>

          {showPrice && (
            <span className="text-sm font-semibold text-slate-900">
              {formatPrice(Number(m.price))}
            </span>
          )}
        </div>

        <div className="mt-2 flex-1" />

        {isPurchasable(m) && (
          <button
            type="button"
            onClick={() => onAdd(m)}
            className="relative z-10 w-full rounded-lg bg-blue-600 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            {inCartQuantity > 0
              ? `${t('inCart')} (${inCartQuantity})`
              : t('addToCart')}
          </button>
        )}
      </div>
    </article>
  );
});

function CartItem({
  line,
  formatPrice,
  onChangeQuantity,
  onRemove,
}: {
  line: CartLine;
  formatPrice: PriceFormatter;
  onChangeQuantity: (medicineId: number, delta: number) => void;
  onRemove: (medicineId: number) => void;
}) {
  const t = useTranslations('shop');
  const { medicine, quantity } = line;
  const iconButton =
    'rounded p-1 text-slate-500 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';

  return (
    <li className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-slate-900">
          {medicine.brandName}
        </p>
        <p className="text-xs text-slate-500">
          {formatPrice(Number(medicine.price))} × {quantity}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => onChangeQuantity(medicine.id, -1)}
          className={iconButton}
          aria-label={t('decreaseQuantity')}
        >
          <Minus className="h-3.5 w-3.5" aria-hidden />
        </button>

        <span className="w-5 text-center text-xs font-medium tabular-nums text-slate-900">
          {quantity}
        </span>

        <button
          type="button"
          onClick={() => onChangeQuantity(medicine.id, 1)}
          className={iconButton}
          aria-label={t('increaseQuantity')}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden />
        </button>

        <button
          type="button"
          onClick={() => onRemove(medicine.id)}
          className="ml-1 rounded p-1 text-red-500 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          aria-label={t('removeItem')}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    </li>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function ShopPage() {
  const t = useTranslations('shop');
  const f = useFormat();

  const [search, setSearch] = useState('');
  const [dosageForm, setDosageForm] = useState<string>(ALL_FORMS);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search);

  const { data: medicines, isLoading } = useMedicineCatalogue({
    q: debouncedSearch,
    dosageForm: dosageForm === ALL_FORMS ? undefined : dosageForm,
  });

  const cart = useCart();
  const createOrder = useCreateOrder();

  const formatPrice = useCallback<PriceFormatter>(
    (value) => f.currency(value),
    [f],
  );

  const formLabel = useCallback(
    (form: string) => (form === ALL_FORMS ? t('allForms') : t(`forms.${form}`)),
    [t],
  );

  const handleCheckout = async () => {
    setCheckoutError(null);

    try {
      const result = await createOrder.mutateAsync(
        cart.lines.map((l) => ({
          medicineId: l.medicine.id,
          quantity: l.quantity,
        })),
      );
      window.location.assign(result.gatewayUrl);
    } catch (err) {
      setCheckoutError(getErrorMessage(err, t('checkoutFailed')));
    }
  };

  return (
    <div className="w-full px-4 py-6 lg:px-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {t('title')}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
      </header>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
        {/* Catalogue */}
        <section aria-label={t('title')}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder={t('searchPlaceholder')}
          />

          <DosageFormFilter
            value={dosageForm}
            onChange={setDosageForm}
            label={formLabel}
          />

          <div className="mt-3">
            {isLoading ? (
              <ListSkeleton rows={6} />
            ) : !medicines?.length ? (
              <EmptyState
                icon={PackageSearch}
                title={t('noneTitle')}
                description={t('noneBody')}
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {medicines.map((m) => (
                  <MedicineCard
                    key={m.id}
                    medicine={m}
                    inCartQuantity={cart.quantities.get(m.id) ?? 0}
                    onAdd={cart.add}
                    formatPrice={formatPrice}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Cart */}
        <Card className="h-fit lg:sticky lg:top-20">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <ShoppingCart className="h-4 w-4 text-slate-400" aria-hidden />
            <h2 className="text-sm font-semibold text-slate-900">
              {t('cartTitle')}
            </h2>
          </div>

          {cart.lines.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">{t('cartEmpty')}</p>
          ) : (
            <div className="mt-3 space-y-3">
              <ul className="space-y-3">
                {cart.lines.map((line) => (
                  <CartItem
                    key={line.medicine.id}
                    line={line}
                    formatPrice={formatPrice}
                    onChangeQuantity={cart.changeQuantity}
                    onRemove={cart.remove}
                  />
                ))}
              </ul>

              <div className="border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500">{t('estimatedTotal')}</span>
                  <span className="font-semibold text-slate-900">
                    {formatPrice(cart.estimatedTotal)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {t('finalPriceNote')}
                </p>
              </div>

              {checkoutError && (
                <p role="alert" className="text-xs text-red-600">
                  {checkoutError}
                </p>
              )}

              <Button
                fullWidth
                onClick={handleCheckout}
                disabled={createOrder.isPending}
              >
                {createOrder.isPending ? t('processing') : t('checkout')}
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}