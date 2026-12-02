import type { EnviarMensagemRequest, LeituraMensagemResumo, MensagensNaoLidasResumo, OSMensagemResumo } from '@oficina/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

const mensagensKey = (ordemServicoId: string) => ['ordem-servico', ordemServicoId, 'mensagens'] as const;
const naoLidasKey = (ordemServicoId: string) => ['ordem-servico', ordemServicoId, 'mensagens-nao-lidas'] as const;
const leiturasKey = (ordemServicoId: string) => ['ordem-servico', ordemServicoId, 'mensagens-leituras'] as const;

export function useMensagensOSQuery(ordemServicoId: string) {
  return useQuery({
    queryKey: mensagensKey(ordemServicoId),
    queryFn: async () => {
      const { data } = await apiClient.get<OSMensagemResumo[]>(`/ordens-servico/${ordemServicoId}/mensagens`);
      return data;
    },
    refetchInterval: 5_000,
  });
}

export function useEnviarMensagemMutation(ordemServicoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: EnviarMensagemRequest) => {
      const { data } = await apiClient.post<OSMensagemResumo>(`/ordens-servico/${ordemServicoId}/mensagens`, payload);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: mensagensKey(ordemServicoId) }),
  });
}

export function useMensagensNaoLidasQuery(ordemServicoId: string) {
  return useQuery({
    queryKey: naoLidasKey(ordemServicoId),
    queryFn: async () => {
      const { data } = await apiClient.get<MensagensNaoLidasResumo>(`/ordens-servico/${ordemServicoId}/mensagens/nao-lidas`);
      return data;
    },
    refetchInterval: 15_000,
  });
}

export function useLeiturasMensagensQuery(ordemServicoId: string) {
  return useQuery({
    queryKey: leiturasKey(ordemServicoId),
    queryFn: async () => {
      const { data } = await apiClient.get<LeituraMensagemResumo[]>(`/ordens-servico/${ordemServicoId}/mensagens/leituras`);
      return data;
    },
    refetchInterval: 5_000,
  });
}

export function useMarcarMensagensLidasMutation(ordemServicoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await apiClient.patch(`/ordens-servico/${ordemServicoId}/mensagens/lida`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: naoLidasKey(ordemServicoId) }),
  });
}

export interface EnviarMensagemFotoInput {
  uri: string;
  mimeType: string;
  nomeArquivo: string;
}

export function useEnviarMensagemFotoMutation(ordemServicoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: EnviarMensagemFotoInput) => {
      const formData = new FormData();
      formData.append('file', { uri: input.uri, name: input.nomeArquivo, type: input.mimeType } as unknown as Blob);

      const { data } = await apiClient.post<OSMensagemResumo>(`/ordens-servico/${ordemServicoId}/mensagens/foto`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: mensagensKey(ordemServicoId) }),
  });
}
