import { useQuery } from '@tanstack/react-query';
import api, { unwrap } from '@/lib/api';

export interface CatalogueMedicine {
  id: number;
  brandName: string;
  genericName: string;
  strength: string;
  dosageForm: string;
  price: string;
  isAvailable: boolean;
  imageUrl?: string | null;
  inventory?: { stockQty: number };
}

export interface CatalogueFilters {
  q?: string;
  dosageForm?: string;
}

export function useMedicineCatalogue(filters: CatalogueFilters) {
  const query = filters.q?.trim() ?? '';

  return useQuery<CatalogueMedicine[]>({
    queryKey: ['shop', 'medicines', filters],
    queryFn: async () => {
      return unwrap<CatalogueMedicine[]>(
        await api.get('/medicines', {
          params: {
            q: query || undefined,
            dosageForm: filters.dosageForm || undefined,
          },
        }),
      );
    },
  });
}
export interface MedicineDetail extends CatalogueMedicine {
  manufacturer?: string;
  description?: string;
}

export function useMedicine(id: number) {
  return useQuery<MedicineDetail | undefined>({
    queryKey: ['shop', 'medicine', id],
    enabled: Number.isFinite(id) && id > 0,
    queryFn: async () => {
      const medicines = await unwrap<CatalogueMedicine[]>(
        await api.get('/medicines'),
      );
      return medicines.find((medicine) => medicine.id === id) as
        | MedicineDetail
        | undefined;
    },
  });
}