export const ORDEM_SERVICO_STATUSES = [
  'ENTRADA',
  'AGUARDANDO_DIAGNOSTICO',
  'EM_DIAGNOSTICO',
  'ORCAMENTO',
  'AGUARDANDO_APROVACAO',
  'APROVADO',
  'AGUARDANDO_PECAS',
  'EM_EXECUCAO',
  'EM_TESTE',
  'FINALIZADO',
  'AGUARDANDO_RETIRADA',
  'ENTREGUE',
] as const;

export type OrdemServicoStatus = (typeof ORDEM_SERVICO_STATUSES)[number];

/**
 * Próximos status possíveis a partir do atual — normalmente 1 (fluxo linear),
 * mas alguns pontos ramificam (ex: aprovado pode ir direto pra execução se o
 * serviço não depender de peça, sem passar por "aguardando peças"). Array
 * vazio = status terminal.
 */
export const PROXIMOS_STATUS_POSSIVEIS: Record<OrdemServicoStatus, OrdemServicoStatus[]> = {
  ENTRADA: ['AGUARDANDO_DIAGNOSTICO'],
  AGUARDANDO_DIAGNOSTICO: ['EM_DIAGNOSTICO'],
  EM_DIAGNOSTICO: ['ORCAMENTO'],
  ORCAMENTO: ['AGUARDANDO_APROVACAO'],
  AGUARDANDO_APROVACAO: ['APROVADO'],
  APROVADO: ['AGUARDANDO_PECAS', 'EM_EXECUCAO'],
  AGUARDANDO_PECAS: ['EM_EXECUCAO'],
  EM_EXECUCAO: ['EM_TESTE'],
  EM_TESTE: ['FINALIZADO'],
  FINALIZADO: ['AGUARDANDO_RETIRADA'],
  AGUARDANDO_RETIRADA: ['ENTREGUE'],
  ENTREGUE: [],
};

export const ORDEM_SERVICO_STATUS_LABELS: Record<OrdemServicoStatus, string> = {
  ENTRADA: 'Entrada',
  AGUARDANDO_DIAGNOSTICO: 'Aguardando diagnóstico',
  EM_DIAGNOSTICO: 'Em diagnóstico',
  ORCAMENTO: 'Orçamento',
  AGUARDANDO_APROVACAO: 'Aguardando aprovação',
  APROVADO: 'Aprovado',
  AGUARDANDO_PECAS: 'Aguardando peças',
  EM_EXECUCAO: 'Em execução',
  EM_TESTE: 'Em teste',
  FINALIZADO: 'Finalizado',
  AGUARDANDO_RETIRADA: 'Aguardando retirada',
  ENTREGUE: 'Entregue',
};

export const FOTO_ENTRADA_SLOTS = [
  { chave: 'FRENTE', label: 'Frente' },
  { chave: 'TRASEIRA', label: 'Traseira' },
  { chave: 'LATERAL_DIREITA', label: 'Lat. dir.' },
  { chave: 'LATERAL_ESQUERDA', label: 'Lat. esq.' },
  { chave: 'PAINEL_KM', label: 'Painel/km' },
  { chave: 'MOTOR', label: 'Motor' },
] as const;

export type FotoEntradaSlot = (typeof FOTO_ENTRADA_SLOTS)[number]['chave'];

export const OS_MIDIA_TIPOS = [
  'FOTO_ENTRADA',
  'VIDEO_ENTRADA',
  'AUDIO_RECLAMACAO',
  'ASSINATURA_ENTRADA',
  'FOTO_AVARIA',
  'ASSINATURA_APROVACAO',
  'ASSINATURA_CHECKLIST',
] as const;

export type OSMidiaTipo = (typeof OS_MIDIA_TIPOS)[number];

export interface VeiculoResumo {
  id: string;
  placa: string;
  marca: string | null;
  modelo: string | null;
  ano: number | null;
  motorizacao: string | null;
  combustivel: string | null;
}

export interface ClienteResumo {
  id: string;
  nome: string;
  telefone: string | null;
}

export type VeiculoLookupResponse =
  | {
      encontrado: true;
      veiculo: VeiculoResumo;
      cliente: ClienteResumo;
      totalOrdensServicoAnteriores: number;
      passagemAtual: number;
    }
  | { encontrado: false };

export interface OSMidiaResumo {
  id: string;
  tipo: OSMidiaTipo;
  slot: string | null;
  url: string;
  mimeType: string;
  tamanhoBytes: number;
  duracaoSegundos: number | null;
  createdAt: string;
}

export interface OSAvariaResumo {
  id: string;
  descricao: string;
  origem: 'CATALOGO' | 'MANUAL';
  marcada: boolean;
  midias: OSMidiaResumo[];
}

export type CardFamilia = 'PRE_EXECUCAO' | 'EXECUCAO' | 'FINALIZACAO';

export const FAMILIA_POR_STATUS: Record<OrdemServicoStatus, CardFamilia> = {
  ENTRADA: 'PRE_EXECUCAO',
  AGUARDANDO_DIAGNOSTICO: 'PRE_EXECUCAO',
  EM_DIAGNOSTICO: 'PRE_EXECUCAO',
  ORCAMENTO: 'PRE_EXECUCAO',
  AGUARDANDO_APROVACAO: 'PRE_EXECUCAO',
  APROVADO: 'PRE_EXECUCAO',
  AGUARDANDO_PECAS: 'PRE_EXECUCAO',
  EM_EXECUCAO: 'EXECUCAO',
  EM_TESTE: 'EXECUCAO',
  FINALIZADO: 'FINALIZACAO',
  AGUARDANDO_RETIRADA: 'FINALIZACAO',
  ENTREGUE: 'FINALIZACAO',
};

/** Quem está com o intervalo de tempo aberto agora nesta OS (produtivo ou pausado). */
export interface ExecucaoAtivo {
  usuarioId: string;
  usuarioNome: string;
  tipo: 'PRODUTIVO' | 'PARADO';
  desde: string;
  motivoPausaNome: string | null;
}

/** Presente nas famílias EXECUCAO (ao vivo) e FINALIZACAO (resumo estático) — ver FAMILIA_POR_STATUS. */
export interface ExecucaoResumo {
  tempoPrevistoSegundos: number;
  tempoProdutivoSegundos: number;
  atrasada: boolean;
  /** Só em EXECUCAO — quem está com o intervalo aberto agora. */
  ativo: ExecucaoAtivo | null;
  /** Quem mais produziu tempo na OS, mesmo depois de finalizada (sem intervalo aberto). */
  mecanicoPrincipal: { usuarioId: string; usuarioNome: string } | null;
}

export interface OrdemServicoResumo {
  id: string;
  numero: number;
  status: OrdemServicoStatus;
  statusDesde: string;
  veiculo: VeiculoResumo;
  cliente: ClienteResumo;
  kmEntrada: number | null;
  createdAt: string;
  /** Só quando FAMILIA_POR_STATUS[status] === 'EXECUCAO'. */
  execucao?: ExecucaoResumo;
  /** Maior prioridade entre as atribuições ativas de qualquer serviço da OS. */
  prioridade?: OSServicoPrioridade | null;
  /** Só quando FAMILIA_POR_STATUS[status] === 'FINALIZACAO' — quem mudou pro status atual. */
  finalizadoPorNome?: string | null;
  /** Só quando FAMILIA_POR_STATUS[status] === 'EXECUCAO' — nunca inclui custo/hora bruto, só o % final. */
  margem?: MargemResumo | null;
}

export interface MargemResumo {
  percentual: number | null;
  abaixoDoMinimo: boolean;
}

export interface OrdemServicoDetalhe extends OrdemServicoResumo {
  combustivelEntrada: string | null;
  reclamacaoCliente: string | null;
  confirmadaEm: string | null;
  /** Quem criou a OS/vistoria de entrada. */
  criadoPorNome: string | null;
  midias: OSMidiaResumo[];
  avarias: OSAvariaResumo[];
  totalOrdensServicoAnteriores: number;
  servicos: OSServicoResumo[];
  diagnostico: OSDiagnosticoResumo | null;
}

/**
 * Mecânico atribuído pra avaliar o veículo e dar o parecer — não implica que
 * ele vá executar o reparo (isso é OSServicoAtribuicao, criado na fase de
 * orçamento). `comentario` null até o mecânico registrar o achado.
 */
export interface OSDiagnosticoResumo {
  mecanicoId: string;
  mecanicoNome: string;
  comentario: string | null;
}

/** Usado na tela do Mecânico: uma OS aguardando o parecer dele. */
export interface OSDiagnosticoAtribuidoResumo {
  ordemServicoId: string;
  ordemServicoNumero: number;
  veiculo: VeiculoResumo;
  cliente: ClienteResumo;
  status: OrdemServicoStatus;
  comentario: string | null;
}

export interface DefinirDiagnosticoRequest {
  mecanicoId?: string;
  comentario?: string;
}

export interface CriarOrdemServicoRequest {
  placa: string;
  veiculoId?: string;
  cliente: { id?: string; nome?: string; telefone?: string };
  veiculo?: {
    marca?: string;
    modelo?: string;
    ano?: number;
    motorizacao?: string;
    combustivel?: string;
  };
  kmEntrada?: number;
  combustivelEntrada?: string;
  reclamacaoCliente?: string;
}

export type AtualizarOrdemServicoRequest = Pick<
  CriarOrdemServicoRequest,
  'kmEntrada' | 'combustivelEntrada' | 'reclamacaoCliente'
>;

export type KanbanAgrupado = Partial<Record<OrdemServicoStatus, OrdemServicoResumo[]>>;

// --- Fase 3 (Corte 1): controle de tempo e responsável por serviço ---

export const OS_SERVICO_STATUSES = ['PENDENTE', 'EM_ANDAMENTO', 'PAUSADO', 'CONCLUIDO'] as const;
export type OSServicoStatus = (typeof OS_SERVICO_STATUSES)[number];

export const OS_SERVICO_PRIORIDADES = ['BAIXA', 'NORMAL', 'ALTA', 'URGENTE'] as const;
export type OSServicoPrioridade = (typeof OS_SERVICO_PRIORIDADES)[number];

export interface MotivoPausaResumo {
  id: string;
  nome: string;
}

export interface OSServicoAtribuicaoResumo {
  id: string;
  usuarioId: string;
  usuarioNome: string;
  prioridade: OSServicoPrioridade;
  prazo: string | null;
}

export interface OSServicoResumo {
  id: string;
  ordemServicoId: string;
  descricao: string;
  tempoPrevistoMinutos: number;
  valorCobrado: number;
  status: OSServicoStatus;
  atribuicoes: OSServicoAtribuicaoResumo[];
}

/** Usado na tela do Mecânico: um serviço atribuído a ele, com o contexto da OS. */
export interface OSServicoAtribuidoResumo extends OSServicoResumo {
  ordemServico: {
    id: string;
    numero: number;
    veiculo: VeiculoResumo;
    cliente: ClienteResumo;
  };
  /** Intervalo aberto (produtivo ou pausado) deste serviço, se houver. */
  apontamentoAberto: { tipo: 'PRODUTIVO' | 'PARADO'; iniciadoEm: string; motivoPausaNome: string | null } | null;
}

export interface CriarOSServicoRequest {
  descricao: string;
  tempoPrevistoMinutos: number;
  valorCobrado: number;
  tipoServicoId?: string;
}

export interface AtribuirOSServicoRequest {
  usuarioId: string;
  prioridade?: OSServicoPrioridade;
  prazo?: string;
}

export interface PausarApontamentoRequest {
  motivoPausaId: string;
  observacao?: string;
}

export interface AlterarStatusOrdemServicoRequest {
  status: OrdemServicoStatus;
  observacao?: string;
}

// --- Fase 3 (Corte 2): chat da OS ---

export const OS_MENSAGEM_TIPOS = ['TEXTO', 'FOTO'] as const;
export type OSMensagemTipo = (typeof OS_MENSAGEM_TIPOS)[number];

export interface OSMensagemResumo {
  id: string;
  autorId: string;
  autorNome: string;
  tipo: OSMensagemTipo;
  conteudo: string | null;
  url: string | null;
  mimeType: string | null;
  createdAt: string;
}

export interface EnviarMensagemRequest {
  conteudo: string;
}

export interface MensagensNaoLidasResumo {
  total: number;
}

/** Até onde um participante (que não seja quem está consultando) leu o chat. */
export interface LeituraMensagemResumo {
  usuarioId: string;
  usuarioNome: string;
  lidaEm: string;
}
