import type { FinanceiroResumo, PainelResumo, PatioDetalhe, PeriodoPainel, ProdutividadeResumo } from '@oficina/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from './client';

export function usePainelQuery(periodo: PeriodoPainel, inicio?: Date, fim?: Date) {
  const inicioIso = inicio?.toISOString();
  const fimIso = fim?.toISOString();

  return useQuery({
    queryKey: ['painel', periodo, inicioIso, fimIso],
    queryFn: async () => {
      const { data } = await apiClient.get<PainelResumo>('/painel', {
        params: { periodo, inicio: inicioIso, fim: fimIso },
      });
      return data;
    },
    refetchInterval: 60_000,
    // Troca de período mantém o dado anterior na tela (em vez de sumir tudo
    // e mostrar um spinner) enquanto o novo período carrega por baixo.
    placeholderData: keepPreviousData,
  });
}

export function usePatioDetalheQuery() {
  return useQuery({
    queryKey: ['painel', 'patio'],
    queryFn: async () => {
      const { data } = await apiClient.get<PatioDetalhe>('/painel/patio');
      return data;
    },
    refetchInterval: 30_000,
  });
}

export function useFinanceiroResumoQuery(periodo: PeriodoPainel, inicio?: Date, fim?: Date) {
  const inicioIso = inicio?.toISOString();
  const fimIso = fim?.toISOString();

  return useQuery({
    queryKey: ['painel', 'financeiro', periodo, inicioIso, fimIso],
    queryFn: async () => {
      const { data } = await apiClient.get<FinanceiroResumo>('/painel/financeiro', {
        params: { periodo, inicio: inicioIso, fim: fimIso },
      });
      return data;
    },
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useProdutividadeResumoQuery(periodo: PeriodoPainel, inicio?: Date, fim?: Date) {
  const inicioIso = inicio?.toISOString();
  const fimIso = fim?.toISOString();

  return useQuery({
    queryKey: ['painel', 'produtividade', periodo, inicioIso, fimIso],
    queryFn: async () => {
      const { data } = await apiClient.get<ProdutividadeResumo>('/painel/produtividade', {
        params: { periodo, inicio: inicioIso, fim: fimIso },
      });
      return data;
    },
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
  });
}
