import type { CriarCustoFuncionarioRequest, CustoFuncionarioResumo, FuncionarioComCustoResumo } from '@oficina/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

const FUNCIONARIOS_KEY = ['funcionarios', 'custos'] as const;

export function useFuncionariosCustoQuery() {
  return useQuery({
    queryKey: FUNCIONARIOS_KEY,
    queryFn: async () => {
      const { data } = await apiClient.get<FuncionarioComCustoResumo[]>('/funcionarios/custos');
      return data;
    },
  });
}

export function useCriarCustoFuncionarioMutation(usuarioId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (dto: CriarCustoFuncionarioRequest) => {
      const { data } = await apiClient.post<CustoFuncionarioResumo>(`/funcionarios/${usuarioId}/custos`, dto);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: FUNCIONARIOS_KEY }),
  });
}
