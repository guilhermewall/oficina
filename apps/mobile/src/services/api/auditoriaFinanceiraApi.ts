import type { AuditoriaOcorrenciaResumo } from '@oficina/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

const geralKey = ['auditoria-financeira'] as const;
const porOSKey = (ordemServicoId: string) => ['ordem-servico', ordemServicoId, 'auditoria-financeira'] as const;

export function useAuditoriaFinanceiraGeralQuery() {
  return useQuery({
    queryKey: geralKey,
    queryFn: async () => {
      const { data } = await apiClient.get<AuditoriaOcorrenciaResumo[]>('/auditoria-financeira');
      return data;
    },
    refetchInterval: 30_000,
  });
}

export function useAuditoriaFinanceiraResolvidasQuery(habilitada: boolean) {
  return useQuery({
    queryKey: [...geralKey, 'resolvidas'],
    queryFn: async () => {
      const { data } = await apiClient.get<AuditoriaOcorrenciaResumo[]>('/auditoria-financeira/resolvidas');
      return data;
    },
    enabled: habilitada,
  });
}

export function useAuditoriaFinanceiraOSQuery(ordemServicoId: string) {
  return useQuery({
    queryKey: porOSKey(ordemServicoId),
    queryFn: async () => {
      const { data } = await apiClient.get<AuditoriaOcorrenciaResumo[]>(`/ordens-servico/${ordemServicoId}/auditoria-financeira`);
      return data;
    },
  });
}

export function useResolverOcorrenciaMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.patch(`/auditoria-financeira/${id}/resolver`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: geralKey });
      queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] === 'ordem-servico' && query.queryKey[2] === 'auditoria-financeira' });
      queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] === 'painel' && query.queryKey[1] === 'financeiro' });
    },
  });
}
