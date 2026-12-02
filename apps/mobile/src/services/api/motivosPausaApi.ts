import type { MotivoPausaResumo } from '@oficina/shared';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';

export function useMotivosPausaQuery() {
  return useQuery({
    queryKey: ['motivos-pausa'],
    queryFn: async () => {
      const { data } = await apiClient.get<MotivoPausaResumo[]>('/motivos-pausa');
      return data;
    },
  });
}
