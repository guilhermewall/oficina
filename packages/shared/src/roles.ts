export const ROLES = [
  'PROPRIETARIO',
  'GESTOR',
  'FINANCEIRO',
  'COMPRAS',
  'VENDAS',
  'MECANICO',
  'AUXILIAR',
] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  PROPRIETARIO: 'Proprietário',
  GESTOR: 'Gestor',
  FINANCEIRO: 'Financeiro',
  COMPRAS: 'Compras',
  VENDAS: 'Vendas / Atendimento',
  MECANICO: 'Mecânico',
  AUXILIAR: 'Auxiliar',
};

/**
 * Papéis exibidos como cards na tela de login (RoleSelectScreen).
 * É apenas UX/pré-seleção: a autorização real sempre vem do `role`
 * retornado pelo backend após autenticar, nunca do card clicado.
 */
export const LOGIN_ROLE_OPTIONS: Role[] = [
  'MECANICO',
  'GESTOR',
  'FINANCEIRO',
  'COMPRAS',
  'VENDAS',
  'AUXILIAR',
  'PROPRIETARIO',
];
