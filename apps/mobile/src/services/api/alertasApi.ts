import type { AlertaResumo } from '@oficina/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

const alertasKey = ['alertas'] as const;
const naoLidosKey = ['alertas', 'contagem'] as const;

export function useAlertasNaoLidosQuery() {
  return useQuery({
    queryKey: alertasKey,
    queryFn: async () => {
      const { data } = await apiClient.get<AlertaResumo[]>('/alertas');
      return data;
    },
    refetchInterval: 30_000,
  });
}

export function useAlertasContagemQuery() {
  return useQuery({
    queryKey: naoLidosKey,
    queryFn: async () => {
      const { data } = await apiClient.get<{ total: number }>('/alertas/contagem');
      return data;
    },
    refetchInterval: 30_000,
  });
}

export function useMarcarAlertaLidoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.patch(`/alertas/${id}/lida`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: alertasKey });
      queryClient.invalidateQueries({ queryKey: naoLidosKey });
    },
  });
}
