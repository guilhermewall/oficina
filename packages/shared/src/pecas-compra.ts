export const OS_PECA_STATUSES = ['SOLICITADA', 'COTADA', 'COMPRADA', 'RECEBIDA', 'APLICADA'] as const;
export type OSPecaStatus = (typeof OS_PECA_STATUSES)[number];

export const OS_PECA_STATUS_LABELS: Record<OSPecaStatus, string> = {
  SOLICITADA: 'Solicitada',
  COTADA: 'Cotada',
  COMPRADA: 'Comprada',
  RECEBIDA: 'Recebida',
  APLICADA: 'Aplicada',
};

export type AbaPecasCompra =
  | 'precisa_acao'
  | 'todas'
  | 'atrasadas'
  | 'solicitada'
  | 'cotada'
  | 'comprada'
  | 'recebida'
  | 'aplicada_nao_cobrada';

export interface CotacaoResumo {
  id: string;
  fornecedorNome: string;
  preco: number;
  prazoHoras: number | null;
}

export interface PecaCompraResumo {
  id: string;
  ordemServicoId: string;
  ordemServicoNumero: number;
  veiculoPlaca: string;
  descricao: string;
  codigoReferencia: string | null;
  quantidade: number;
  status: OSPecaStatus;
  cobradoEm: string | null;
  custoUnitario: number | null;
  precoVendaUnitario: number | null;
  fornecedorEscolhidoNome: string | null;
  prazoPrometido: string | null;
  /** Só quando status COMPRADA e prazoPrometido já passou. */
  atrasadaDias: number | null;
  custoOcupacaoEstimado: number | null;
  cotacoes: CotacaoResumo[];
}

export interface PecasCompraFluxo {
  totalItens: number;
  valorTotalEmFluxo: number;
  contagemPorStatus: {
    solicitada: number;
    cotada: number;
    comprada: number;
    recebida: number;
    aplicadaCobrada: number;
    aplicadaNaoCobrada: number;
  };
  itens: PecaCompraResumo[];
}

export interface SolicitarPecaRequest {
  pecaId?: string;
  descricaoAvulsa?: string;
  codigoReferencia?: string;
  quantidade?: number;
}

export interface AdicionarCotacaoRequest {
  fornecedorId?: string;
  fornecedorNome?: string;
  preco: number;
  prazoHoras?: number;
}

export interface AprovarCompraRequest {
  cotacaoId: string;
}

export interface AplicarPecaRequest {
  precoVendaUnitario: number;
}

export interface PecaResumo {
  id: string;
  codigo: string | null;
  nome: string;
  marca: string | null;
  categoria: string | null;
}

export interface FornecedorResumo {
  id: string;
  nome: string;
  contato: string | null;
}
