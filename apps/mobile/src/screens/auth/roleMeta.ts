import { type Role } from '@oficina/shared';
import type { IoniconName } from '../../shared/icon';

interface RoleMeta {
  icon: IoniconName;
  description: string;
}

export const ROLE_META: Record<Role, RoleMeta> = {
  MECANICO: { icon: 'construct-outline', description: 'Só suas OS, tempo e paradas' },
  GESTOR: { icon: 'bar-chart-outline', description: 'Indicadores, equipe e operação' },
  FINANCEIRO: { icon: 'cash-outline', description: 'Valores, pagamentos e relatórios' },
  COMPRAS: { icon: 'cart-outline', description: 'Cotações, fornecedores e peças' },
  VENDAS: { icon: 'chatbubble-outline', description: 'Entrada de veículo, orçamento, cliente' },
  AUXILIAR: { icon: 'hand-left-outline', description: 'Atividades atribuídas a você' },
  PROPRIETARIO: { icon: 'shield-checkmark-outline', description: 'Acesso completo à oficina' },
};
