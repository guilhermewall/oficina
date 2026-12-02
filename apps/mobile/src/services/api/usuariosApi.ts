import type { UsuarioResumo } from '@oficina/shared';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';

export function useMecanicosQuery() {
  return useQuery({
    queryKey: ['usuarios', 'mecanicos'],
    queryFn: async () => {
      const { data } = await apiClient.get<UsuarioResumo[]>('/usuarios/mecanicos');
      return data;
    },
  });
}
