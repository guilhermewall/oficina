import type { OSServicoPrioridade } from '@oficina/shared';

/** Classe de borda do card conforme a maior prioridade de serviço atribuída na OS. */
export function bordaPorPrioridade(prioridade: OSServicoPrioridade | null | undefined): string {
  if (prioridade === 'URGENTE') return 'border-2 border-red-400';
  if (prioridade === 'ALTA') return 'border-2 border-orange-300';
  return 'border border-slate-200';
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  const primeira = partes[0]?.charAt(0) ?? '';
  const ultima = partes.length > 1 ? partes[partes.length - 1].charAt(0) : '';
  return (primeira + ultima).toUpperCase();
}
