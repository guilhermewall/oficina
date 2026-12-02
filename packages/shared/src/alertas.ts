export const ALERTA_TIPOS = ['ENTRADA_VEICULO', 'ENTREGA', 'VEICULO_PARADO'] as const;
export type AlertaTipo = (typeof ALERTA_TIPOS)[number];

export interface AlertaResumo {
  id: string;
  tipo: AlertaTipo;
  mensagem: string;
  ordemServicoId: string | null;
  criadoEm: string;
  lidoEm: string | null;
}
