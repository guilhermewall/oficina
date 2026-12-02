import type {
  AbaPecasCompra,
  AdicionarCotacaoRequest,
  AplicarPecaRequest,
  AprovarCompraRequest,
  FornecedorResumo,
  PecasCompraFluxo,
} from '@oficina/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

const PECAS_COMPRA_KEY = (aba: AbaPecasCompra) => ['pecas-compra', aba] as const;

export function usePecasCompraQuery(aba: AbaPecasCompra) {
  return useQuery({
    queryKey: PECAS_COMPRA_KEY(aba),
    queryFn: async () => {
      const { data } = await apiClient.get<PecasCompraFluxo>('/pecas-compra', { params: { aba } });
      return data;
    },
    refetchInterval: 30_000,
    // totalItens/valorTotalEmFluxo/contagemPorStatus vêm sempre do conjunto completo
    // (não mudam por aba) — sem isso, trocar de aba fazia esses números somem e
    // "piscarem" de novo a cada clique enquanto a nova aba carregava por baixo.
    placeholderData: keepPreviousData,
  });
}

export function useFornecedoresQuery() {
  return useQuery({
    queryKey: ['fornecedores'],
    queryFn: async () => {
      const { data } = await apiClient.get<FornecedorResumo[]>('/fornecedores');
      return data;
    },
  });
}

function useInvalidarPecasCompra() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['pecas-compra'] });
}

export function useAdicionarCotacaoMutation(osPecaId: string) {
  const invalidar = useInvalidarPecasCompra();
  return useMutation({
    mutationFn: async (dto: AdicionarCotacaoRequest) => {
      const { data } = await apiClient.post(`/os-pecas/${osPecaId}/cotacoes`, dto);
      return data;
    },
    onSuccess: invalidar,
  });
}

export function useAprovarCompraMutation(osPecaId: string) {
  const invalidar = useInvalidarPecasCompra();
  return useMutation({
    mutationFn: async (dto: AprovarCompraRequest) => {
      const { data } = await apiClient.post(`/os-pecas/${osPecaId}/aprovar-compra`, dto);
      return data;
    },
    onSuccess: invalidar,
  });
}

export function useReceberMutation(osPecaId: string) {
  const invalidar = useInvalidarPecasCompra();
  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post(`/os-pecas/${osPecaId}/receber`);
      return data;
    },
    onSuccess: invalidar,
  });
}

export function useAplicarPecaMutation(osPecaId: string) {
  const invalidar = useInvalidarPecasCompra();
  return useMutation({
    mutationFn: async (dto: AplicarPecaRequest) => {
      const { data } = await apiClient.post(`/os-pecas/${osPecaId}/aplicar`, dto);
      return data;
    },
    onSuccess: invalidar,
  });
}

export function useCobrarMutation(osPecaId: string) {
  const invalidar = useInvalidarPecasCompra();
  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post(`/os-pecas/${osPecaId}/cobrar`);
      return data;
    },
    onSuccess: invalidar,
  });
}
