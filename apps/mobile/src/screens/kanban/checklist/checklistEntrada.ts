import type { OSMidiaResumo } from '@oficina/shared';

/**
 * Assinatura que vale pro checklist: a coletada na própria seção (mais recente
 * e específica) ou, na falta dela, a da vistoria de entrada. A de entrada nunca
 * é apagada ao refazer — por isso a assinatura do checklist é um tipo separado.
 */
export function assinaturaDoChecklist(midias: OSMidiaResumo[]): OSMidiaResumo | null {
  return (
    midias.find((m) => m.tipo === 'ASSINATURA_CHECKLIST') ??
    midias.find((m) => m.tipo === 'ASSINATURA_ENTRADA') ??
    null
  );
}
