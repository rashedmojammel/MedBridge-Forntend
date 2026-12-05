'use client';

import { useState } from 'react';
import { Building2, Check, MapPin, Phone, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useFacilities } from '@/hooks/useFacilities';
import Badge from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import type { Facility } from '@/types';

/**
 * Directory-backed facility picker. Availability shown here is evidence with a
 * provenance (verified/reported/unknown) — never a guaranteed bed, which the
 * directory hint says explicitly for emergency referrals.
 */
export default function FacilityPicker({
  value,
  onSelect,
  error,
}: {
  value?: Facility | null;
  onSelect: (facility: Facility | null) => void;
  error?: string;
}) {
  const t = useTranslations('referrals');
  const tf = useTranslations('enums.facilityType');
  const ta = useTranslations('enums.availability');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);

  const { data, isLoading } = useFacilities({
    search: search.trim() || undefined,
    accepting: 'true',
    limit: 8,
  });
  const facilities = data?.items ?? [];

  if (value) {
    return (
      <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Building2 className="h-4 w-4 shrink-0 text-blue-600" aria-hidden />
              <span className="truncate">{value.name}</span>
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
              <MapPin className="h-3 w-3" aria-hidden />
              {[value.upazila, value.district].filter(Boolean).join(', ')}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              <Badge tone="blue">{tf(value.type)}</Badge>
              {value.emergencyAvailable && <Badge tone="red">{t('emergencyAvailable')}</Badge>}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-600"
            aria-label={t('freeText')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        className={cn(
          'flex h-10 items-center gap-2 rounded-lg border bg-white px-3',
          error
            ? 'border-red-400 focus-within:ring-2 focus-within:ring-red-100'
            : 'border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100',
        )}
      >
        <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={t('facilitySearchPlaceholder')}
          className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />
      </div>

      {open && (
        <div className="mt-1.5 max-h-64 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-sm">
          {isLoading ? (
            <p className="px-3 py-3 text-sm text-slate-500">{t('facilitySearch')}…</p>
          ) : !facilities.length ? (
            <p className="px-3 py-3 text-sm text-slate-500">{t('noFacilities')}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {facilities.map((facility) => (
                <li key={facility.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(facility);
                      setOpen(false);
                    }}
                    className="flex w-full items-start gap-2 px-3 py-2.5 text-left transition-colors hover:bg-slate-50"
                  >
                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900">
                        {facility.name}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                        <span>{[facility.upazila, facility.district].filter(Boolean).join(', ')}</span>
                        <span className="text-slate-300">·</span>
                        <span>{tf(facility.type)}</span>
                        {facility.emergencyAvailable && (
                          <span className="font-medium text-red-600">{t('emergencyAvailable')}</span>
                        )}
                      </span>
                      {facility.services?.length ? (
                        <span className="mt-1 flex flex-wrap gap-1">
                          {facility.services.slice(0, 3).map((s) => (
                            <span
                              key={s.id}
                              className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600"
                            >
                              {s.name}
                              {s.availability !== 'VERIFIED' && (
                                <span className="ml-1 text-slate-400">
                                  ({ta(s.availability)})
                                </span>
                              )}
                            </span>
                          ))}
                        </span>
                      ) : null}
                    </span>
                    <Check className="mt-1 h-4 w-4 shrink-0 text-transparent" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {value?.phone && (
        <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
          <Phone className="h-3 w-3" aria-hidden />
          {value.phone}
        </p>
      )}
    </div>
  );
}
