export interface OficinaConfiguracaoResumo {
  margemMinimaPecasPct: number;
  margemMinimaGeralPct: number;
  toleranciaDesvioHorasPct: number;
  custoOcupacaoDiariaEstimado: number;
  metaUtilizacaoHorasPct: number;
  /**
   * Opt-in da oficina para recursos que enviam dado do cliente final (áudio, foto,
   * texto da OS) a um provedor externo de IA. Nasce desligado.
   */
  iaAtivada: boolean;
}

export type AtualizarConfiguracaoRequest = Partial<OficinaConfiguracaoResumo>;

/** Recursos opcionais ligados na oficina — visível a qualquer usuário logado. */
export interface OficinaRecursos {
  iaAtivada: boolean;
}
