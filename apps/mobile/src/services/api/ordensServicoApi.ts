import type {
  AlterarStatusOrdemServicoRequest,
  AtualizarOrdemServicoRequest,
  AuditoriaResumo,
  CriarOrdemServicoRequest,
  CriarOSServicoRequest,
  DefinirDiagnosticoRequest,
  KanbanAgrupado,
  OrdemServicoDetalhe,
  OSAvariaResumo,
  OSDiagnosticoAtribuidoResumo,
  OSDiagnosticoResumo,
  OSMidiaResumo,
  OSMidiaTipo,
  OSServicoResumo,
  SolicitarPecaRequest,
} from '@oficina/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

const ordemServicoKey = (id: string) => ['ordem-servico', id] as const;

async function buscarOrdemServico(id: string): Promise<OrdemServicoDetalhe> {
  const { data } = await apiClient.get<OrdemServicoDetalhe>(`/ordens-servico/${id}`);
  return data;
}

export function useOrdemServicoQuery(id: string | undefined) {
  return useQuery({
    queryKey: ordemServicoKey(id ?? ''),
    queryFn: () => buscarOrdemServico(id!),
    enabled: Boolean(id),
  });
}

export function useRascunhoAbertoQuery() {
  return useQuery({
    queryKey: ['ordem-servico', 'rascunho-aberto'],
    queryFn: async () => {
      const { data } = await apiClient.get<OrdemServicoDetalhe | null>('/ordens-servico/rascunho-aberto');
      return data;
    },
  });
}

export function useCriarOrdemServicoMutation() {
  return useMutation({
    mutationFn: async (payload: CriarOrdemServicoRequest) => {
      const { data } = await apiClient.post<OrdemServicoDetalhe>('/ordens-servico', payload);
      return data;
    },
  });
}

export function useAtualizarOrdemServicoMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AtualizarOrdemServicoRequest) => {
      const { data } = await apiClient.patch<OrdemServicoDetalhe>(`/ordens-servico/${id}`, payload);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ordemServicoKey(id) }),
  });
}

export function useAdicionarAvariaMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { descricao: string; origem?: 'CATALOGO' | 'MANUAL' }) => {
      const { data } = await apiClient.post<OSAvariaResumo>(`/ordens-servico/${id}/avarias`, payload);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ordemServicoKey(id) }),
  });
}

export function useMarcarAvariaMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (avariaId: string) => {
      const { data } = await apiClient.patch<OSAvariaResumo>(`/ordens-servico/${id}/avarias/${avariaId}`, {});
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ordemServicoKey(id) }),
  });
}

export interface UploadMidiaInput {
  uri: string;
  mimeType: string;
  nomeArquivo: string;
  tipo: OSMidiaTipo;
  slot?: string;
  osAvariaId?: string;
  duracaoSegundos?: number;
}

/** Função pura (fora de hook) — usada quando o id da OS só existe depois de outra mutation resolver. */
export async function uploadMidia(id: string, input: UploadMidiaInput): Promise<OSMidiaResumo> {
  const formData = new FormData();
  // React Native aceita esse formato de objeto pro FormData (uri/name/type),
  // diferente do Blob usado no browser.
  formData.append('file', { uri: input.uri, name: input.nomeArquivo, type: input.mimeType } as unknown as Blob);
  formData.append('tipo', input.tipo);
  if (input.slot) formData.append('slot', input.slot);
  if (input.osAvariaId) formData.append('osAvariaId', input.osAvariaId);
  if (input.duracaoSegundos !== undefined) formData.append('duracaoSegundos', String(input.duracaoSegundos));

  const { data } = await apiClient.post<OSMidiaResumo>(`/ordens-servico/${id}/midias`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export function useUploadMidiaMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UploadMidiaInput) => uploadMidia(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ordemServicoKey(id) }),
  });
}

export function useConfirmarOrdemServicoMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.patch<OrdemServicoDetalhe>(`/ordens-servico/${id}/confirmar`, {});
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ordemServicoKey(id) });
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
    },
  });
}

export function useKanbanQuery() {
  return useQuery({
    queryKey: ['kanban'],
    queryFn: async () => {
      const { data } = await apiClient.get<KanbanAgrupado>('/ordens-servico', { params: { agrupado: true } });
      return data;
    },
    refetchInterval: 15_000, // cards de execução mostram tempo/estado ao vivo
  });
}

export function useCriarOSServicoMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CriarOSServicoRequest) => {
      const { data } = await apiClient.post<OSServicoResumo>(`/ordens-servico/${id}/servicos`, payload);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ordemServicoKey(id) }),
  });
}

export function useSolicitarPecaMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SolicitarPecaRequest) => {
      const { data } = await apiClient.post(`/ordens-servico/${id}/pecas`, payload);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['pecas-compra'] }),
  });
}

export function useDefinirDiagnosticoMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: DefinirDiagnosticoRequest) => {
      const { data } = await apiClient.put<OSDiagnosticoResumo>(`/ordens-servico/${id}/diagnostico`, payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ordemServicoKey(id) });
      queryClient.invalidateQueries({ queryKey: ['diagnosticos-atribuidos'] });
    },
  });
}

export function useAuditoriaQuery(ordemServicoId: string) {
  return useQuery({
    queryKey: ['ordem-servico', ordemServicoId, 'auditoria'],
    queryFn: async () => {
      const { data } = await apiClient.get<AuditoriaResumo>(`/ordens-servico/${ordemServicoId}/auditoria`);
      return data;
    },
  });
}

export function useDiagnosticosAtribuidosQuery() {
  return useQuery({
    queryKey: ['diagnosticos-atribuidos'],
    queryFn: async () => {
      const { data } = await apiClient.get<OSDiagnosticoAtribuidoResumo[]>('/ordens-servico/diagnosticos-atribuidos');
      return data;
    },
  });
}

export function useAlterarStatusMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AlterarStatusOrdemServicoRequest) => {
      const { data } = await apiClient.patch<OrdemServicoDetalhe>(`/ordens-servico/${id}/status`, payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ordemServicoKey(id) });
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
    },
  });
}
