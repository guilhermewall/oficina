export const CATEGORIAS_EVENTO_AUDITORIA = ['geral', 'dinheiro', 'pecas', 'tempo'] as const;
export type CategoriaEventoAuditoria = (typeof CATEGORIAS_EVENTO_AUDITORIA)[number];

export const TIPOS_EVENTO_AUDITORIA = [
  'STATUS_ALTERADO',
  'DIAGNOSTICO_ATRIBUIDO',
  'DIAGNOSTICO_CONCLUIDO',
  'SERVICO_CRIADO',
  'SERVICO_ATRIBUIDO',
  'SERVICO_ATRIBUICAO_REMOVIDA',
  'SERVICO_INICIADO',
  'SERVICO_PAUSADO',
  'SERVICO_RETOMADO',
  'SERVICO_FINALIZADO',
  'ASSINATURA_ENTRADA_COLETADA',
  'ASSINATURA_APROVACAO_COLETADA',
  'FOTO_ADICIONADA',
  'VIDEO_ADICIONADO',
  'AUDIO_ADICIONADO',
  'PECA_SOLICITADA',
  'PECA_COTACAO_ADICIONADA',
  'PECA_COMPRA_APROVADA',
  'PECA_RECEBIDA',
  'PECA_APLICADA',
  'PECA_COBRADA',
] as const;

export type TipoEventoAuditoria = (typeof TIPOS_EVENTO_AUDITORIA)[number];

export interface AuditoriaEventoResumo {
  id: string;
  tipo: TipoEventoAuditoria;
  categoria: CategoriaEventoAuditoria;
  descricao: string;
  usuarioNome: string | null;
  usuarioRole: string | null;
  criadoEm: string;
  /** Fim do intervalo, quando o evento representa uma faixa de tempo (ex: parada). */
  finalizadoEm: string | null;
  /** Texto adicional livre — motivo da parada, parecer do diagnóstico, etc. */
  motivo: string | null;
  /** Tempo produtivo total, quando o evento representa a conclusão de um trabalho (ex: serviço finalizado). */
  duracaoMinutos: number | null;
  midiaUrl: string | null;
  /** true = evento importante o bastante pra já vir expandido na própria linha do tempo (ex: parada). */
  destaque: boolean;
}

export interface AuditoriaResumo {
  /** Texto gerado por regras (não é LLM ainda — ver plano de IA mapeado para depois). */
  resumo: string;
  eventos: AuditoriaEventoResumo[];
}
