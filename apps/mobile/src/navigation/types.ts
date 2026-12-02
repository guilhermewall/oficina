export type AuthStackParamList = {
  Login: undefined;
};

export type EntradaStackParamList = {
  EntradaVeiculo: undefined;
  VistoriaEntrada: { ordemServicoId: string };
  RevisaoEntrada: { ordemServicoId: string };
};

export type KanbanStackParamList = {
  Kanban: undefined;
  OSDetalhe: { ordemServicoId: string };
  OSAuditoria: { ordemServicoId: string };
  ChatOS: { ordemServicoId: string };
};

export type PainelStackParamList = {
  Painel: undefined;
  OSDetalhe: { ordemServicoId: string };
  OSAuditoria: { ordemServicoId: string };
  ChatOS: { ordemServicoId: string };
};

export type MecanicoStackParamList = {
  MecanicoHome: undefined;
  ChatOS: { ordemServicoId: string };
};

export type MaisStackParamList = {
  Mais: undefined;
  Funcionarios: undefined;
  FuncionarioCustoForm: { usuarioId: string; usuarioNome: string };
};
