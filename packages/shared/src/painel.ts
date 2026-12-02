export const PERIODOS_PAINEL = ['hoje', 'semana', 'mes', 'periodo'] as const;
export type PeriodoPainel = (typeof PERIODOS_PAINEL)[number];

export interface KpiComVariacao {
  valor: number;
  variacaoPct: number | null;
}

export interface PontoSerieDiaria {
  data: string;
  faturamento: number;
  custo: number;
}

export type TipoAlertaPainel =
  | 'aprovacao_pendente'
  | 'execucao_atrasada'
  | 'peca_nao_faturada'
  | 'margem_abaixo_meta';

/** Superset de TipoAlertaPainel — peça comprada atrasada aparece em "OS que precisam de você" mas não tem alerta próprio no topo. */
export type TipoMotivoOSPrecisaDeVoce = TipoAlertaPainel | 'peca_atrasada';

export interface AlertaPainel {
  tipo: TipoAlertaPainel;
  titulo: string;
  quantidade: number;
  impactoValor?: number;
}

/**
 * Carros que estão fisicamente no pátio agora, agrupados pelas mesmas famílias
 * de `FAMILIA_POR_STATUS` (ver ordens-servico.ts). Não depende do período
 * selecionado no painel — é sempre "agora". `prontos` exclui ENTREGUE, porque
 * carro entregue já saiu do pátio.
 */
export interface PatioResumo {
  aFazer: number;
  emServico: number;
  prontos: number;
}

export interface OSPrecisaDeVoceResumo {
  ordemServicoId: string;
  ordemServicoNumero: number;
  veiculoPlaca: string;
  motivo: string;
  statusLabel: string;
  valor: number;
  tipo: TipoMotivoOSPrecisaDeVoce;
}

export interface PainelResumo {
  periodo: PeriodoPainel;
  inicio: string;
  fim: string;
  saudeScore: number;
  saudeLabel: string;
  saudeVariacao: number;
  /** Gerado por regras a partir dos KPIs (não é IA de verdade ainda — ver comentário no backend). */
  resumoIA: string;
  faturamento: KpiComVariacao;
  custo: KpiComVariacao;
  lucroBruto: KpiComVariacao;
  margemBrutaPct: KpiComVariacao;
  /** Meta de faturamento do mês, configurada em OficinaConfiguracao. 0 = sem meta definida. */
  metaFaturamentoMensal: number;
  carrosNaOficina: number;
  patio: PatioResumo;
  entreguesHoje: number;
  atrasados: number;
  serieDiaria: PontoSerieDiaria[];
  horasVendidas: number;
  horasDisponiveis: number;
  utilizacaoPct: number;
  metaUtilizacaoPct: number;
  alertas: AlertaPainel[];
  osPrecisamDeVoce: OSPrecisaDeVoceResumo[];
}

// ---- Painel v3 (submenus Pátio / Financeiro / Produtividade) ----

export type SeveridadePainel = 'critico' | 'custo' | 'atencao' | 'neutro';

export interface PatioEmServicoItem {
  ordemServicoId: string;
  ordemServicoNumero: number;
  veiculoPlaca: string;
  veiculoModelo: string | null;
  servico: string | null;
  horasPrevistas: number;
  horasReais: number;
  estado: 'rodando' | 'pausado';
  motivoPausa: string | null;
  mecanicoNome: string | null;
  rodandoDesde: string | null;
  atrasada: boolean;
}

export interface PatioAguardandoItem {
  ordemServicoId: string;
  ordemServicoNumero: number;
  veiculoPlaca: string;
  veiculoModelo: string | null;
  statusLabel: string;
  tempoParadoHoras: number;
  motivo: string;
  severidade: SeveridadePainel;
}

export interface PatioProntoItem {
  ordemServicoId: string;
  ordemServicoNumero: number;
  veiculoPlaca: string;
  diasNoPatio: number;
}

export interface PatioDetalhe {
  contadores: { emServico: number; aguardando: number; prontos: number };
  emServico: PatioEmServicoItem[];
  aguardando: { paradosMais48h: PatioAguardandoItem[]; fila: PatioAguardandoItem[] };
  prontos: PatioProntoItem[];
}

export interface FinanceiroVazamento {
  id: string;
  titulo: string;
  contexto: string;
  valor: number;
  ordemServicoId: string;
}

export interface FinanceiroResumo {
  periodo: PeriodoPainel;
  inicio: string;
  fim: string;
  venda: { total: number; pecas: number; maoDeObra: number };
  vazamentos: FinanceiroVazamento[];
  totalRecuperavel: number;
}

export interface ProdutividadeEquipeItem {
  usuarioId: string;
  nome: string;
  iniciais: string;
  horasVendidas: number;
  horasApontadas: number;
  eficienciaPct: number;
  lucroGerado: number;
  diagnostico: string | null;
}

export interface ProdutividadeResumo {
  periodo: PeriodoPainel;
  inicio: string;
  fim: string;
  osPorDia: number;
  tempoMedioHoras: number;
  horasParada: number;
  equipe: ProdutividadeEquipeItem[];
}
