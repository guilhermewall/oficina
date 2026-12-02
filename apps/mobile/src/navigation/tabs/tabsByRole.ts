import type { Role } from '@oficina/shared';
import {
  entradaTab,
  kanbanTab,
  maisTab,
  mecanicoHomeTab,
  painelTab,
  pecasTab,
  placeholderHomeTab,
  type TabConfig,
} from './tabDefinitions';

/**
 * Único lugar a editar quando um papel ganhar tabs próprias.
 * Fase 2a implementa GESTOR por completo (é o que o mockup do cliente define);
 * os demais ficam com um default seguro até confirmarmos com o cliente.
 */
export const TABS_BY_ROLE: Record<Role, TabConfig[]> = {
  GESTOR: [painelTab, kanbanTab, entradaTab, pecasTab, maisTab],
  PROPRIETARIO: [painelTab, kanbanTab, entradaTab, pecasTab, maisTab], // TODO(fase2a): confirmar tabs do Proprietário
  MECANICO: [mecanicoHomeTab, maisTab], // TODO(fase2a): confirmar tabs do Mecânico
  FINANCEIRO: [placeholderHomeTab, maisTab], // TODO(fase2a): confirmar tabs do Financeiro
  COMPRAS: [placeholderHomeTab, maisTab], // TODO(fase2a): confirmar tabs de Compras
  VENDAS: [placeholderHomeTab, maisTab], // TODO(fase2a): confirmar tabs de Vendas/Atendimento
  AUXILIAR: [placeholderHomeTab, maisTab], // TODO(fase2a): confirmar tabs do Auxiliar
};
