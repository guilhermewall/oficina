export const AUDITORIA_REGRA_TIPOS = [
  'PECA_MARGEM_ABAIXO_MINIMO',
  'OS_MARGEM_GERAL_ABAIXO_MINIMO',
  'DESVIO_HORAS_ACIMA_TOLERANCIA',
] as const;
export type AuditoriaRegraTipo = (typeof AUDITORIA_REGRA_TIPOS)[number];

export const AUDITORIA_OCORRENCIA_STATUSES = ['PENDENTE', 'RESOLVIDA'] as const;
export type AuditoriaOcorrenciaStatus = (typeof AUDITORIA_OCORRENCIA_STATUSES)[number];

export const AUDITORIA_REGRA_TIPO_LABELS: Record<AuditoriaRegraTipo, string> = {
  PECA_MARGEM_ABAIXO_MINIMO: 'Peça abaixo da margem mínima',
  OS_MARGEM_GERAL_ABAIXO_MINIMO: 'OS abaixo da margem mínima',
  DESVIO_HORAS_ACIMA_TOLERANCIA: 'Desvio de horas acima da tolerância',
};

export interface AuditoriaOcorrenciaResumo {
  id: string;
  tipo: AuditoriaRegraTipo;
  descricao: string;
  impactoValor: number | null;
  status: AuditoriaOcorrenciaStatus;
  ordemServicoId: string;
  ordemServicoNumero: number;
  veiculoPlaca: string;
  criadoEm: string;
  /** Só quando status === 'RESOLVIDA'. */
  resolvidoEm?: string;
  resolvidoPorNome?: string;
}
