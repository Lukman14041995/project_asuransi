import { useQuery } from '@tanstack/react-query';
import { api } from './client';
import type { SoOption } from '../shared/so';

/**
 * Daftar SO selalu diambil dari database lewat backend. Admin membatalkan
 * cache `['so']` setelah tambah/edit, jadi opsi baru langsung muncul.
 */
export function useSoOptions() {
  const query = useQuery({
    queryKey: ['so'],
    queryFn: async () => ((await api.get('/so')).data.data.sos as SoOption[]) ?? [],
    staleTime: 5 * 60_000,
    retry: false,
  });

  return {
    options: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
  };
}
