import type { AtribuirOSServicoRequest, OSServicoAtribuicaoResumo, OSServicoAtribuidoResumo, PausarApontamentoRequest } from '@oficina/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

const SERVICOS_ATRIBUIDOS_KEY = ['os-servicos', 'atribuidos-a-mim'] as const;

export function useServicosAtribuidosQuery() {
  return useQuery({
    queryKey: SERVICOS_ATRIBUIDOS_KEY,
    queryFn: async () => {
      const { data } = await apiClient.get<OSServicoAtribuidoResumo[]>('/os-servicos', { params: { atribuidoA: 'me' } });
      return data;
    },
    refetchInterval: 30_000, // mantém o cronômetro/estado de outros dispositivos razoavelmente em dia
  });
}

function useApontamentoMutation(acao: 'iniciar' | 'pausar' | 'retomar' | 'finalizar') {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ osServicoId, dto }: { osServicoId: string; dto?: PausarApontamentoRequest }) => {
      await apiClient.post(`/os-servicos/${osServicoId}/apontamentos/${acao}`, dto ?? {});
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SERVICOS_ATRIBUIDOS_KEY }),
  });
}

export const useIniciarApontamentoMutation = () => useApontamentoMutation('iniciar');
export const usePausarApontamentoMutation = () => useApontamentoMutation('pausar');
export const useRetomarApontamentoMutation = () => useApontamentoMutation('retomar');
export const useFinalizarApontamentoMutation = () => useApontamentoMutation('finalizar');

export function useAtribuirOSServicoMutation(osServicoId: string, ordemServicoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (dto: AtribuirOSServicoRequest) => {
      const { data } = await apiClient.post<OSServicoAtribuicaoResumo>(`/os-servicos/${osServicoId}/atribuicoes`, dto);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ordem-servico', ordemServicoId] }),
  });
}
