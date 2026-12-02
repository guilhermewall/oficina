import type { VeiculoLookupResponse } from '@oficina/shared';
import { useMutation } from '@tanstack/react-query';
import { apiClient } from './client';

async function lookupVeiculo(placa: string): Promise<VeiculoLookupResponse> {
  const { data } = await apiClient.get<VeiculoLookupResponse>('/veiculos/lookup', { params: { placa } });
  return data;
}

export function useVeiculoLookupMutation() {
  return useMutation({ mutationFn: lookupVeiculo });
}
