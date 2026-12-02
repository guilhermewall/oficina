import type { OficinaRecursos } from '@oficina/shared';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';

/**
 * Recursos opcionais da oficina. Hoje só informa se a IA foi autorizada —
 * o app usa isso pra não oferecer ditado/leitura de placa a quem não ligou.
 */
export function useRecursosOficinaQuery() {
  return useQuery({
    queryKey: ['oficina', 'recursos'],
    queryFn: async () => {
      const { data } = await apiClient.get<OficinaRecursos>('/oficinas/recursos');
      return data;
    },
    staleTime: 5 * 60_000,
  });
}
