import { Injectable } from '@nestjs/common';
import {
  AUDITORIA_REGRA_TIPO_LABELS,
  FAMILIA_POR_STATUS,
  ORDEM_SERVICO_STATUS_LABELS,
  formatPlacaExibicao,
  type AlertaPainel,
  type FinanceiroResumo,
  type FinanceiroVazamento,
  type OSPrecisaDeVoceResumo,
  type PainelResumo,
  type PatioAguardandoItem,
  type PatioDetalhe,
  type PatioEmServicoItem,
  type PatioProntoItem,
  type PatioResumo,
  type PeriodoPainel,
  type PontoSerieDiaria,
  type ProdutividadeEquipeItem,
  type ProdutividadeResumo,
} from '@oficina/shared';
import { OrdemServicoStatus, Prisma } from '@prisma/client';
import { AuditoriaFinanceiraService } from '../auditoria-financeira/auditoria-financeira.service';
import { OrdensServicoService } from '../ordens-servico/ordens-servico.service';
import { OsPecasService } from '../os-pecas/os-pecas.service';
import { PrismaService } from '../prisma/prisma.service';

const DIA_MS = 24 * 60 * 60 * 1000;
const HORAS_LIMITE_APROVACAO_PENDENTE = 5;
const DIAS_SERIE_DIARIA = 14;

interface FaturamentoCusto {
  faturamento: number;
  custo: number;
}

function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

@Injectable()
export class PainelService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ordensServicoService: OrdensServicoService,
    private readonly osPecasService: OsPecasService,
    private readonly auditoriaFinanceiraService: AuditoriaFinanceiraService,
  ) {}

  async buscarResumo(
    oficinaId: string,
    periodo: PeriodoPainel,
    inicioParam: string | undefined,
    fimParam: string | undefined,
  ): Promise<PainelResumo> {
    const { inicio, fim, inicioAnterior, fimAnterior } = this.resolverIntervalo(periodo, inicioParam, fimParam);
    const inicioHoje = new Date(new Date().setHours(0, 0, 0, 0));

    const [
      config,
      atual,
      anterior,
      patioPorStatus,
      entreguesHoje,
      serieDiaria,
      mecanicos,
      kanbanExecucao,
      pecasFluxo,
      aguardandoAprovacao,
    ] = await Promise.all([
      this.prisma.oficinaConfiguracao.findUnique({ where: { oficinaId } }),
      this.buscarFaturamentoCusto(oficinaId, inicio, fim),
      this.buscarFaturamentoCusto(oficinaId, inicioAnterior, fimAnterior),
      // Um groupBy só serve o total e a quebra por família (ver montarPatio) —
      // duas queries separadas poderiam divergir entre si.
      this.prisma.ordemServico.groupBy({
        by: ['status'],
        where: { oficinaId, confirmadaEm: { not: null }, status: { not: OrdemServicoStatus.ENTREGUE } },
        _count: { _all: true },
      }),
      this.prisma.oSHistorico.count({
        where: { statusNovo: OrdemServicoStatus.ENTREGUE, ordemServico: { oficinaId }, criadoEm: { gte: inicioHoje } },
      }),
      this.buscarSerieDiaria(oficinaId, DIAS_SERIE_DIARIA),
      this.prisma.usuario.findMany({ where: { oficinaId, role: 'MECANICO', ativo: true }, select: { id: true } }),
      this.ordensServicoService.listarKanban(oficinaId, [OrdemServicoStatus.EM_EXECUCAO, OrdemServicoStatus.EM_TESTE], false),
      this.osPecasService.listar(oficinaId, 'precisa_acao'),
      this.prisma.ordemServico.findMany({
        where: { oficinaId, confirmadaEm: { not: null }, status: OrdemServicoStatus.AGUARDANDO_APROVACAO },
        include: { veiculo: true, servicos: { select: { valorCobrado: true } } },
      }),
    ]);

    const margemMinimaPct = Number(config?.margemMinimaGeralPct ?? 0);
    const metaUtilizacaoPct = Number(config?.metaUtilizacaoHorasPct ?? 75);

    const { patio, carrosNaOficina } = this.montarPatio(patioPorStatus);

    const horasDisponiveisMes = mecanicos.length > 0 ? await this.somarHorasProdutivasMes(oficinaId) : 0;
    const proporcaoPeriodo = this.proporcaoPeriodo(periodo, inicio, fim);
    const horasDisponiveis = horasDisponiveisMes * proporcaoPeriodo;
    const horasVendidas = await this.somarHorasProdutivas(oficinaId, inicio, fim);
    const utilizacaoPct = horasDisponiveis > 0 ? (horasVendidas / horasDisponiveis) * 100 : 0;

    const ordensExecucao = Object.values(kanbanExecucao).flat() as Array<{
      id: string;
      numero: number;
      veiculo: { placa: string };
      execucao?: { atrasada: boolean; tempoPrevistoSegundos: number; tempoProdutivoSegundos: number } | null;
      margem?: { percentual: number | null; abaixoDoMinimo: boolean } | null;
      servicos?: never;
    }>;
    const execucaoAtrasada = ordensExecucao.filter((os) => os.execucao?.atrasada);
    const margemAbaixoMeta = ordensExecucao.filter((os) => os.margem?.abaixoDoMinimo);

    const aprovacaoAtrasada = aguardandoAprovacao.filter((os) => {
      const horasParada = (Date.now() - os.statusDesde.getTime()) / (60 * 60 * 1000);
      return horasParada >= HORAS_LIMITE_APROVACAO_PENDENTE;
    });

    const pecasNaoFaturadas = pecasFluxo.itens.filter((item) => item.status === 'APLICADA' && !item.cobradoEm);
    const pecasAtrasadas = pecasFluxo.itens.filter((item) => item.atrasadaDias !== null);
    const impactoOcupacaoTotal = pecasAtrasadas.reduce((soma, item) => soma + (item.custoOcupacaoEstimado ?? 0), 0);

    const atrasados = new Set([...execucaoAtrasada.map((os) => os.id), ...pecasAtrasadas.map((item) => item.ordemServicoId)]).size;

    const todosAlertas: AlertaPainel[] = [
      { tipo: 'aprovacao_pendente', titulo: `OS aguardando aprovação há mais de ${HORAS_LIMITE_APROVACAO_PENDENTE}h`, quantidade: aprovacaoAtrasada.length },
      { tipo: 'execucao_atrasada', titulo: 'OS acima do tempo previsto', quantidade: execucaoAtrasada.length },
      {
        tipo: 'peca_nao_faturada',
        titulo: 'Peças aplicadas e não faturadas',
        quantidade: pecasNaoFaturadas.length,
        impactoValor: pecasNaoFaturadas.reduce((soma, item) => soma + (item.precoVendaUnitario ?? 0) * item.quantidade, 0),
      },
      { tipo: 'margem_abaixo_meta', titulo: 'OS com margem abaixo da meta', quantidade: margemAbaixoMeta.length },
    ];
    const alertas = todosAlertas.filter((a) => a.quantidade > 0);

    const osPrecisamDeVoce = await this.montarOSPrecisamDeVoce({
      aprovacaoAtrasada,
      execucaoAtrasada,
      margemAbaixoMeta,
      pecasAtrasadas,
      pecasNaoFaturadas,
    });

    const lucroBrutoAtual = atual.faturamento - atual.custo;
    const lucroBrutoAnterior = anterior.faturamento - anterior.custo;
    const margemAtual = atual.faturamento > 0 ? (lucroBrutoAtual / atual.faturamento) * 100 : 0;
    const margemAnterior = anterior.faturamento > 0 ? (lucroBrutoAnterior / anterior.faturamento) * 100 : 0;

    const saude = this.calcularSaude({ margemAtual, margemMinimaPct, utilizacaoPct, metaUtilizacaoPct, atrasados });
    const saudeAnterior = this.calcularSaude({
      margemAtual: margemAnterior,
      margemMinimaPct,
      utilizacaoPct,
      metaUtilizacaoPct,
      atrasados,
    });

    return {
      periodo,
      inicio: inicio.toISOString(),
      fim: fim.toISOString(),
      saudeScore: saude.score,
      saudeLabel: saude.label,
      saudeVariacao: saude.score - saudeAnterior.score,
      resumoIA: this.gerarResumoRegras({
        lucroAtual: lucroBrutoAtual,
        lucroAnterior: lucroBrutoAnterior,
        pecasAtrasadasCount: pecasAtrasadas.length,
        execucaoAtrasadaCount: execucaoAtrasada.length,
        impactoOcupacaoTotal,
        faturamento: atual.faturamento,
      }),
      faturamento: { valor: atual.faturamento, variacaoPct: this.variacaoPct(atual.faturamento, anterior.faturamento) },
      custo: { valor: atual.custo, variacaoPct: this.variacaoPct(atual.custo, anterior.custo) },
      lucroBruto: { valor: lucroBrutoAtual, variacaoPct: this.variacaoPct(lucroBrutoAtual, lucroBrutoAnterior) },
      margemBrutaPct: { valor: margemAtual, variacaoPct: margemAtual - margemAnterior },
      metaFaturamentoMensal: Number(config?.metaFaturamentoMensal ?? 0),
      carrosNaOficina,
      patio,
      entreguesHoje,
      atrasados,
      serieDiaria,
      horasVendidas,
      horasDisponiveis,
      utilizacaoPct,
      metaUtilizacaoPct,
      alertas,
      osPrecisamDeVoce,
    };
  }

  /**
   * Agrupa as OS do pátio nas 3 famílias de `FAMILIA_POR_STATUS`. O `where` da
   * query já exclui ENTREGUE, então o que sobra de FINALIZACAO é justamente
   * "pronto mas ainda no pátio" (finalizado + aguardando retirada).
   */
  private montarPatio(
    linhas: Array<{ status: OrdemServicoStatus; _count: { _all: number } }>,
  ): { patio: PatioResumo; carrosNaOficina: number } {
    const patio: PatioResumo = { aFazer: 0, emServico: 0, prontos: 0 };
    let carrosNaOficina = 0;

    for (const linha of linhas) {
      const quantidade = linha._count._all;
      carrosNaOficina += quantidade;

      const familia = FAMILIA_POR_STATUS[linha.status];
      if (familia === 'PRE_EXECUCAO') {
        patio.aFazer += quantidade;
      } else if (familia === 'EXECUCAO') {
        patio.emServico += quantidade;
      } else {
        patio.prontos += quantidade;
      }
    }

    return { patio, carrosNaOficina };
  }

  private resolverIntervalo(periodo: PeriodoPainel, inicioParam?: string, fimParam?: string) {
    const agora = new Date();
    let inicio: Date;
    let fim = agora;

    if (periodo === 'hoje') {
      inicio = new Date(new Date().setHours(0, 0, 0, 0));
    } else if (periodo === 'semana') {
      inicio = new Date(agora.getTime() - 7 * DIA_MS);
    } else if (periodo === 'mes') {
      inicio = new Date(agora.getFullYear(), agora.getMonth(), 1);
    } else {
      inicio = inicioParam ? new Date(inicioParam) : new Date(agora.getTime() - 30 * DIA_MS);
      fim = fimParam ? new Date(fimParam) : agora;
    }

    const duracaoMs = fim.getTime() - inicio.getTime();
    const fimAnterior = new Date(inicio.getTime() - 1);
    const inicioAnterior = new Date(fimAnterior.getTime() - duracaoMs);

    return { inicio, fim, inicioAnterior, fimAnterior };
  }

  /** Proporção do mês (em horas/mês) que o intervalo selecionado representa — pra escalar a capacidade disponível. */
  private proporcaoPeriodo(periodo: PeriodoPainel, inicio: Date, fim: Date): number {
    if (periodo === 'hoje') return 1 / 22; // ~22 dias úteis/mês
    if (periodo === 'semana') return 7 / 30;
    if (periodo === 'mes') return (fim.getTime() - inicio.getTime()) / (30 * DIA_MS);
    return Math.max(0.01, (fim.getTime() - inicio.getTime()) / (30 * DIA_MS));
  }

  private variacaoPct(atual: number, anterior: number): number | null {
    if (anterior === 0) return null;
    return ((atual - anterior) / Math.abs(anterior)) * 100;
  }

  private calcularSaude(dados: { margemAtual: number; margemMinimaPct: number; utilizacaoPct: number; metaUtilizacaoPct: number; atrasados: number }) {
    // Heurística transparente (não é ciência de dados): parte de uma base
    // neutra de 50 e soma/subtrai por desvio de margem, utilização e atraso.
    // Ajustável depois com dado real de uso — não é definitivo.
    const pontosMargem = Math.min(30, Math.max(-30, (dados.margemAtual - dados.margemMinimaPct) * 2));
    const pontosUtilizacao = Math.min(20, Math.max(-20, (dados.utilizacaoPct - dados.metaUtilizacaoPct) * 0.8));
    const pontosAtraso = Math.min(30, dados.atrasados * 5);
    const score = Math.min(100, Math.max(0, Math.round(50 + pontosMargem + pontosUtilizacao - pontosAtraso)));
    const label = score >= 80 ? 'Ótima' : score >= 60 ? 'Boa' : score >= 40 ? 'Regular' : 'Atenção';
    return { score, label };
  }

  /**
   * Resumo do painel gerado 100% por regras a partir dos KPIs já calculados —
   * decisão explícita do cliente em 2026-08-20 pra não integrar um LLM ainda
   * nesta fase. Trocar por chamada real a um modelo de linguagem na "fase IA"
   * seguinte, usando os mesmos dados de entrada.
   */
  private gerarResumoRegras(dados: {
    lucroAtual: number;
    lucroAnterior: number;
    pecasAtrasadasCount: number;
    execucaoAtrasadaCount: number;
    impactoOcupacaoTotal: number;
    faturamento: number;
  }): string {
    const variacaoLucroPct = dados.lucroAnterior !== 0 ? ((dados.lucroAtual - dados.lucroAnterior) / Math.abs(dados.lucroAnterior)) * 100 : 0;
    const qualificacao = variacaoLucroPct > 5 ? 'bom' : variacaoLucroPct < -5 ? 'fraco' : 'estável';

    const partes: string[] = [
      `Período ${qualificacao}: lucro ${formatarMoeda(dados.lucroAtual)}${
        dados.lucroAnterior !== 0 ? `, ${variacaoLucroPct >= 0 ? 'acima' : 'abaixo'} do período anterior` : ''
      }.`,
    ];

    const problemas: string[] = [];
    if (dados.pecasAtrasadasCount > 0) {
      problemas.push(`${dados.pecasAtrasadasCount} carro(s) parado(s) esperando peça`);
    }
    if (dados.execucaoAtrasadaCount > 0) {
      problemas.push(`${dados.execucaoAtrasadaCount} OS acima do tempo previsto`);
    }
    if (problemas.length > 0) {
      partes.push(`O que está tirando dinheiro: ${problemas.join(' e ')}.`);
    }

    const impactoPct = dados.faturamento > 0 ? (dados.impactoOcupacaoTotal / dados.faturamento) * 100 : 0;
    if (impactoPct >= 0.3) {
      partes.push(`Se resolver só a fila de peças, a margem sobe cerca de ${impactoPct.toFixed(1)} pontos.`);
    }

    return partes.join(' ');
  }

  private async montarOSPrecisamDeVoce(dados: {
    aprovacaoAtrasada: Array<{ id: string; numero: number; veiculo: { placa: string }; statusDesde: Date; servicos: Array<{ valorCobrado: Prisma.Decimal }> }>;
    execucaoAtrasada: Array<{
      id: string;
      numero: number;
      veiculo: { placa: string };
      margem?: { percentual: number | null } | null;
      execucao?: { tempoPrevistoSegundos: number; tempoProdutivoSegundos: number } | null;
    }>;
    margemAbaixoMeta: Array<{ id: string; numero: number; veiculo: { placa: string }; margem?: { percentual: number | null } | null }>;
    pecasAtrasadas: Array<{ ordemServicoId: string; ordemServicoNumero: number; veiculoPlaca: string; atrasadaDias: number | null; custoUnitario: number | null; quantidade: number }>;
    pecasNaoFaturadas: Array<{ ordemServicoId: string; ordemServicoNumero: number; veiculoPlaca: string; precoVendaUnitario: number | null; quantidade: number }>;
  }): Promise<OSPrecisaDeVoceResumo[]> {
    const itens: OSPrecisaDeVoceResumo[] = [];

    for (const os of dados.aprovacaoAtrasada) {
      const valor = os.servicos.reduce((soma, s) => soma + Number(s.valorCobrado), 0);
      const dias = Math.floor((Date.now() - os.statusDesde.getTime()) / DIA_MS);
      itens.push({
        ordemServicoId: os.id,
        ordemServicoNumero: os.numero,
        veiculoPlaca: os.veiculo.placa,
        motivo: dias >= 1 ? `${dias}d sem resposta` : 'sem resposta',
        statusLabel: ORDEM_SERVICO_STATUS_LABELS[OrdemServicoStatus.AGUARDANDO_APROVACAO],
        valor,
        tipo: 'aprovacao_pendente',
      });
    }

    const idsComServicoAValorar = [...new Set([...dados.execucaoAtrasada, ...dados.margemAbaixoMeta].map((os) => os.id))];
    const servicosPorOs =
      idsComServicoAValorar.length > 0
        ? await this.prisma.oSServico.groupBy({
            by: ['ordemServicoId'],
            where: { ordemServicoId: { in: idsComServicoAValorar } },
            _sum: { valorCobrado: true },
          })
        : [];
    const valorPorOsId = new Map(servicosPorOs.map((s) => [s.ordemServicoId, Number(s._sum.valorCobrado ?? 0)]));

    for (const os of dados.execucaoAtrasada) {
      const horasExcedentes = os.execucao
        ? (os.execucao.tempoProdutivoSegundos - os.execucao.tempoPrevistoSegundos) / 3600
        : null;
      const partesMotivo: string[] = [];
      if (os.margem?.percentual != null) partesMotivo.push(`margem ${os.margem.percentual.toFixed(0)}%`);
      if (horasExcedentes !== null && horasExcedentes > 0) partesMotivo.push(`+${horasExcedentes.toFixed(1)}h`);
      itens.push({
        ordemServicoId: os.id,
        ordemServicoNumero: os.numero,
        veiculoPlaca: os.veiculo.placa,
        motivo: partesMotivo.length > 0 ? partesMotivo.join(' · ') : 'acima do previsto',
        statusLabel: ORDEM_SERVICO_STATUS_LABELS[OrdemServicoStatus.EM_EXECUCAO],
        valor: valorPorOsId.get(os.id) ?? 0,
        tipo: 'execucao_atrasada',
      });
    }

    for (const os of dados.margemAbaixoMeta) {
      itens.push({
        ordemServicoId: os.id,
        ordemServicoNumero: os.numero,
        veiculoPlaca: os.veiculo.placa,
        motivo: os.margem?.percentual != null ? `margem ${os.margem.percentual.toFixed(0)}%` : 'margem baixa',
        statusLabel: ORDEM_SERVICO_STATUS_LABELS[OrdemServicoStatus.EM_EXECUCAO],
        valor: valorPorOsId.get(os.id) ?? 0,
        tipo: 'margem_abaixo_meta',
      });
    }

    const idsPecasAtrasadas = dados.pecasAtrasadas.map((item) => item.ordemServicoId);
    const servicosPecasAtrasadas =
      idsPecasAtrasadas.length > 0
        ? await this.prisma.oSServico.groupBy({
            by: ['ordemServicoId'],
            where: { ordemServicoId: { in: idsPecasAtrasadas } },
            _sum: { valorCobrado: true },
          })
        : [];
    const valorPorOsIdPecas = new Map(servicosPecasAtrasadas.map((s) => [s.ordemServicoId, Number(s._sum.valorCobrado ?? 0)]));

    for (const item of dados.pecasAtrasadas) {
      itens.push({
        ordemServicoId: item.ordemServicoId,
        ordemServicoNumero: item.ordemServicoNumero,
        veiculoPlaca: item.veiculoPlaca,
        motivo: `peça atrasada ${item.atrasadaDias}d`,
        statusLabel: ORDEM_SERVICO_STATUS_LABELS[OrdemServicoStatus.AGUARDANDO_PECAS],
        valor: valorPorOsIdPecas.get(item.ordemServicoId) ?? (item.custoUnitario ?? 0) * item.quantidade,
        tipo: 'peca_atrasada',
      });
    }

    for (const item of dados.pecasNaoFaturadas) {
      itens.push({
        ordemServicoId: item.ordemServicoId,
        ordemServicoNumero: item.ordemServicoNumero,
        veiculoPlaca: item.veiculoPlaca,
        motivo: 'peça aplicada não faturada',
        statusLabel: 'Aplicada',
        valor: (item.precoVendaUnitario ?? 0) * item.quantidade,
        tipo: 'peca_nao_faturada',
      });
    }

    return itens;
  }

  private async somarHorasProdutivasMes(oficinaId: string): Promise<number> {
    const custos = await this.prisma.custoFuncionario.findMany({
      where: { usuario: { oficinaId, ativo: true }, vigenciaFim: null },
      select: { horasProdutivasMes: true },
    });
    return custos.reduce((soma, c) => soma + Number(c.horasProdutivasMes), 0);
  }

  private async somarHorasProdutivas(oficinaId: string, inicio: Date, fim: Date): Promise<number> {
    const resultado = await this.prisma.$queryRaw<Array<{ segundos: number }>>(Prisma.sql`
      SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (COALESCE(at.finalizado_em, now()) - at.iniciado_em))), 0)::float8 AS segundos
      FROM apontamentos_tempo at
      JOIN os_servicos osv ON osv.id = at.os_servico_id
      JOIN ordens_servico o ON o.id = osv.ordem_servico_id
      WHERE at.tipo = 'PRODUTIVO' AND o.oficina_id = ${oficinaId} AND at.iniciado_em BETWEEN ${inicio} AND ${fim}
    `);
    return (resultado[0]?.segundos ?? 0) / 3600;
  }

  private async buscarFaturamentoCusto(oficinaId: string, inicio: Date, fim: Date): Promise<FaturamentoCusto> {
    const linhas = await this.prisma.$queryRaw<Array<{ faturamento: number; custo: number }>>(Prisma.sql`
      WITH entregues AS (
        SELECT h.ordem_servico_id
        FROM os_historico h
        JOIN ordens_servico o ON o.id = h.ordem_servico_id
        WHERE h.status_novo = 'ENTREGUE' AND o.oficina_id = ${oficinaId} AND h.criado_em BETWEEN ${inicio} AND ${fim}
      ),
      faturamento_servicos AS (
        SELECT COALESCE(SUM(valor_cobrado), 0)::float8 AS total
        FROM os_servicos WHERE ordem_servico_id IN (SELECT ordem_servico_id FROM entregues)
      ),
      faturamento_pecas AS (
        SELECT COALESCE(SUM(quantidade * preco_venda_unitario), 0)::float8 AS total
        FROM os_pecas WHERE ordem_servico_id IN (SELECT ordem_servico_id FROM entregues) AND status = 'APLICADA'
      ),
      custo_mao_obra AS (
        SELECT COALESCE(SUM(
          EXTRACT(EPOCH FROM (COALESCE(at.finalizado_em, now()) - at.iniciado_em)) / 3600.0 * COALESCE(cf.custo_hora, 0)
        ), 0)::float8 AS total
        FROM apontamentos_tempo at
        JOIN os_servicos osv ON osv.id = at.os_servico_id
        JOIN ordens_servico o ON o.id = osv.ordem_servico_id
        LEFT JOIN LATERAL (
          SELECT
            (
              salario_base * (1 + encargos_pct / 100 + provisao_ferias_pct / 100 + provisao_decimo_pct / 100)
              + beneficios_mensais + outros_custos_mensais
            ) / NULLIF(horas_produtivas_mes, 0) AS custo_hora
          FROM custos_funcionario cf2
          WHERE cf2.usuario_id = at.usuario_id
            AND cf2.vigencia_inicio <= at.iniciado_em
            AND (cf2.vigencia_fim IS NULL OR cf2.vigencia_fim > at.iniciado_em)
          ORDER BY cf2.vigencia_inicio DESC
          LIMIT 1
        ) cf ON true
        WHERE at.tipo = 'PRODUTIVO' AND o.oficina_id = ${oficinaId} AND at.iniciado_em BETWEEN ${inicio} AND ${fim}
      ),
      custo_pecas AS (
        SELECT COALESCE(SUM(quantidade * custo_unitario), 0)::float8 AS total
        FROM os_pecas op
        JOIN ordens_servico o ON o.id = op.ordem_servico_id
        WHERE op.status = 'APLICADA' AND o.oficina_id = ${oficinaId} AND op.aplicado_em BETWEEN ${inicio} AND ${fim}
      )
      SELECT
        (faturamento_servicos.total + faturamento_pecas.total) AS faturamento,
        (custo_mao_obra.total + custo_pecas.total) AS custo
      FROM faturamento_servicos, faturamento_pecas, custo_mao_obra, custo_pecas
    `);
    return { faturamento: linhas[0]?.faturamento ?? 0, custo: linhas[0]?.custo ?? 0 };
  }

  private async buscarSerieDiaria(oficinaId: string, dias: number): Promise<PontoSerieDiaria[]> {
    const inicio = new Date(new Date().setHours(0, 0, 0, 0) - (dias - 1) * DIA_MS);
    const fim = new Date();

    const linhas = await this.prisma.$queryRaw<Array<{ dia: Date; faturamento: number; custo: number }>>(Prisma.sql`
      WITH periodo AS (
        SELECT generate_series(${inicio}::date, ${fim}::date, '1 day')::date AS dia
      ),
      faturamento_dia AS (
        SELECT date_trunc('day', h.criado_em)::date AS dia,
          COALESCE(SUM(sv.valor_cobrado), 0)::float8 + COALESCE(SUM(pc.valor_pecas), 0)::float8 AS faturamento
        FROM os_historico h
        JOIN ordens_servico o ON o.id = h.ordem_servico_id
        LEFT JOIN LATERAL (SELECT SUM(valor_cobrado) AS valor_cobrado FROM os_servicos WHERE ordem_servico_id = o.id) sv ON true
        LEFT JOIN LATERAL (
          SELECT SUM(quantidade * preco_venda_unitario) AS valor_pecas FROM os_pecas WHERE ordem_servico_id = o.id AND status = 'APLICADA'
        ) pc ON true
        WHERE h.status_novo = 'ENTREGUE' AND o.oficina_id = ${oficinaId} AND h.criado_em BETWEEN ${inicio} AND ${fim}
        GROUP BY 1
      ),
      custo_mao_obra_dia AS (
        SELECT date_trunc('day', at.iniciado_em)::date AS dia,
          SUM(
            EXTRACT(EPOCH FROM (COALESCE(at.finalizado_em, now()) - at.iniciado_em)) / 3600.0 * COALESCE(cf.custo_hora, 0)
          )::float8 AS custo
        FROM apontamentos_tempo at
        JOIN os_servicos osv ON osv.id = at.os_servico_id
        JOIN ordens_servico o ON o.id = osv.ordem_servico_id
        LEFT JOIN LATERAL (
          SELECT
            (
              salario_base * (1 + encargos_pct / 100 + provisao_ferias_pct / 100 + provisao_decimo_pct / 100)
              + beneficios_mensais + outros_custos_mensais
            ) / NULLIF(horas_produtivas_mes, 0) AS custo_hora
          FROM custos_funcionario cf2
          WHERE cf2.usuario_id = at.usuario_id
            AND cf2.vigencia_inicio <= at.iniciado_em
            AND (cf2.vigencia_fim IS NULL OR cf2.vigencia_fim > at.iniciado_em)
          ORDER BY cf2.vigencia_inicio DESC
          LIMIT 1
        ) cf ON true
        WHERE at.tipo = 'PRODUTIVO' AND o.oficina_id = ${oficinaId} AND at.iniciado_em BETWEEN ${inicio} AND ${fim}
        GROUP BY 1
      ),
      custo_pecas_dia AS (
        SELECT date_trunc('day', op.aplicado_em)::date AS dia,
          SUM(op.quantidade * op.custo_unitario)::float8 AS custo
        FROM os_pecas op
        JOIN ordens_servico o ON o.id = op.ordem_servico_id
        WHERE op.status = 'APLICADA' AND o.oficina_id = ${oficinaId} AND op.aplicado_em BETWEEN ${inicio} AND ${fim}
        GROUP BY 1
      )
      SELECT
        periodo.dia AS dia,
        COALESCE(faturamento_dia.faturamento, 0) AS faturamento,
        COALESCE(custo_mao_obra_dia.custo, 0) + COALESCE(custo_pecas_dia.custo, 0) AS custo
      FROM periodo
      LEFT JOIN faturamento_dia ON faturamento_dia.dia = periodo.dia
      LEFT JOIN custo_mao_obra_dia ON custo_mao_obra_dia.dia = periodo.dia
      LEFT JOIN custo_pecas_dia ON custo_pecas_dia.dia = periodo.dia
      ORDER BY periodo.dia
    `);

    return linhas.map((linha) => ({
      data: linha.dia.toISOString().slice(0, 10),
      faturamento: Number(linha.faturamento),
      custo: Number(linha.custo),
    }));
  }

  // ---- Painel v3: Pátio / Financeiro / Produtividade ----

  async buscarPatioDetalhe(oficinaId: string): Promise<PatioDetalhe> {
    const agora = Date.now();

    const [emExecucaoAgrupado, aguardandoOrdens, prontosOrdens] = await Promise.all([
      this.ordensServicoService.listarKanban(oficinaId, [OrdemServicoStatus.EM_EXECUCAO, OrdemServicoStatus.EM_TESTE], false),
      this.prisma.ordemServico.findMany({
        where: {
          oficinaId,
          confirmadaEm: { not: null },
          status: {
            in: [
              OrdemServicoStatus.ENTRADA,
              OrdemServicoStatus.AGUARDANDO_DIAGNOSTICO,
              OrdemServicoStatus.EM_DIAGNOSTICO,
              OrdemServicoStatus.ORCAMENTO,
              OrdemServicoStatus.AGUARDANDO_APROVACAO,
              OrdemServicoStatus.APROVADO,
              OrdemServicoStatus.AGUARDANDO_PECAS,
            ],
          },
        },
        include: { veiculo: true },
      }),
      this.prisma.ordemServico.findMany({
        where: {
          oficinaId,
          confirmadaEm: { not: null },
          status: { in: [OrdemServicoStatus.FINALIZADO, OrdemServicoStatus.AGUARDANDO_RETIRADA] },
        },
        include: { veiculo: true },
      }),
    ]);

    const emServicoBruto = Object.values(emExecucaoAgrupado).flat() as Array<{
      id: string;
      numero: number;
      veiculo: { placa: string; modelo: string | null };
      execucao?: {
        tempoPrevistoSegundos: number;
        tempoProdutivoSegundos: number;
        atrasada: boolean;
        ativo: { usuarioNome: string; tipo: 'PRODUTIVO' | 'PARADO'; desde: string; motivoPausaNome: string | null } | null;
        mecanicoPrincipal: { usuarioNome: string } | null;
      } | null;
    }>;

    const servicoAtivoPorOsId =
      emServicoBruto.length > 0 ? await this.buscarDescricaoServicoAtivo(emServicoBruto.map((os) => os.id)) : new Map<string, string>();

    const emServico: PatioEmServicoItem[] = emServicoBruto.map((os) => {
      const exec = os.execucao;
      const pausado = exec?.ativo?.tipo === 'PARADO';
      return {
        ordemServicoId: os.id,
        ordemServicoNumero: os.numero,
        veiculoPlaca: os.veiculo.placa,
        veiculoModelo: os.veiculo.modelo,
        servico: servicoAtivoPorOsId.get(os.id) ?? null,
        horasPrevistas: (exec?.tempoPrevistoSegundos ?? 0) / 3600,
        horasReais: (exec?.tempoProdutivoSegundos ?? 0) / 3600,
        estado: pausado ? 'pausado' : 'rodando',
        motivoPausa: pausado ? (exec?.ativo?.motivoPausaNome ?? null) : null,
        mecanicoNome: exec?.ativo?.usuarioNome ?? exec?.mecanicoPrincipal?.usuarioNome ?? null,
        rodandoDesde: !pausado ? (exec?.ativo?.desde ?? null) : null,
        atrasada: exec?.atrasada ?? false,
      };
    });

    const aguardandoItens: PatioAguardandoItem[] = aguardandoOrdens.map((os) => {
      const tempoParadoHoras = (agora - os.statusDesde.getTime()) / (60 * 60 * 1000);
      return {
        ordemServicoId: os.id,
        ordemServicoNumero: os.numero,
        veiculoPlaca: os.veiculo.placa,
        veiculoModelo: os.veiculo.modelo,
        statusLabel: ORDEM_SERVICO_STATUS_LABELS[os.status],
        tempoParadoHoras,
        motivo: ORDEM_SERVICO_STATUS_LABELS[os.status].toLowerCase(),
        severidade: tempoParadoHoras >= 48 ? 'critico' : tempoParadoHoras >= 24 ? 'atencao' : 'neutro',
      };
    });

    const porTempoDesc = (a: PatioAguardandoItem, b: PatioAguardandoItem) => b.tempoParadoHoras - a.tempoParadoHoras;
    const paradosMais48h = aguardandoItens.filter((i) => i.tempoParadoHoras >= 48).sort(porTempoDesc);
    const fila = aguardandoItens.filter((i) => i.tempoParadoHoras < 48).sort(porTempoDesc);

    const prontos: PatioProntoItem[] = prontosOrdens
      .map((os) => ({
        ordemServicoId: os.id,
        ordemServicoNumero: os.numero,
        veiculoPlaca: os.veiculo.placa,
        diasNoPatio: Math.floor((agora - os.statusDesde.getTime()) / DIA_MS),
      }))
      .sort((a, b) => b.diasNoPatio - a.diasNoPatio);

    return {
      contadores: { emServico: emServico.length, aguardando: aguardandoItens.length, prontos: prontos.length },
      emServico,
      aguardando: { paradosMais48h, fila },
      prontos,
    };
  }

  private async buscarDescricaoServicoAtivo(ordemServicoIds: string[]): Promise<Map<string, string>> {
    const servicos = await this.prisma.oSServico.findMany({
      where: { ordemServicoId: { in: ordemServicoIds }, status: { in: ['EM_ANDAMENTO', 'PAUSADO'] } },
      select: { ordemServicoId: true, descricao: true },
    });
    const mapa = new Map<string, string>();
    for (const s of servicos) {
      if (!mapa.has(s.ordemServicoId)) mapa.set(s.ordemServicoId, s.descricao);
    }
    return mapa;
  }

  async buscarFinanceiroResumo(
    oficinaId: string,
    periodo: PeriodoPainel,
    inicioParam: string | undefined,
    fimParam: string | undefined,
  ): Promise<FinanceiroResumo> {
    const { inicio, fim } = this.resolverIntervalo(periodo, inicioParam, fimParam);

    const [venda, ocorrenciasPendentes] = await Promise.all([
      this.buscarComposicaoVenda(oficinaId, inicio, fim),
      this.auditoriaFinanceiraService.listarPendentes(oficinaId),
    ]);

    const vazamentos: FinanceiroVazamento[] = ocorrenciasPendentes
      .map((o) => ({
        id: o.id,
        titulo: AUDITORIA_REGRA_TIPO_LABELS[o.tipo],
        contexto: `${formatPlacaExibicao(o.veiculoPlaca)} · OS #${o.ordemServicoNumero} · ${o.descricao}`,
        valor: o.impactoValor ?? 0,
        ordemServicoId: o.ordemServicoId,
      }))
      .sort((a, b) => b.valor - a.valor);

    return {
      periodo,
      inicio: inicio.toISOString(),
      fim: fim.toISOString(),
      venda,
      vazamentos,
      totalRecuperavel: vazamentos.reduce((soma, v) => soma + v.valor, 0),
    };
  }

  private async buscarComposicaoVenda(oficinaId: string, inicio: Date, fim: Date): Promise<{ total: number; pecas: number; maoDeObra: number }> {
    const linhas = await this.prisma.$queryRaw<Array<{ mao_de_obra: number; pecas: number }>>(Prisma.sql`
      WITH entregues AS (
        SELECT h.ordem_servico_id
        FROM os_historico h
        JOIN ordens_servico o ON o.id = h.ordem_servico_id
        WHERE h.status_novo = 'ENTREGUE' AND o.oficina_id = ${oficinaId} AND h.criado_em BETWEEN ${inicio} AND ${fim}
      )
      SELECT
        COALESCE((SELECT SUM(valor_cobrado) FROM os_servicos WHERE ordem_servico_id IN (SELECT ordem_servico_id FROM entregues)), 0)::float8 AS mao_de_obra,
        COALESCE((SELECT SUM(quantidade * preco_venda_unitario) FROM os_pecas WHERE ordem_servico_id IN (SELECT ordem_servico_id FROM entregues) AND status = 'APLICADA'), 0)::float8 AS pecas
    `);
    const maoDeObra = linhas[0]?.mao_de_obra ?? 0;
    const pecas = linhas[0]?.pecas ?? 0;
    return { total: maoDeObra + pecas, pecas, maoDeObra };
  }

  async buscarProdutividadeResumo(
    oficinaId: string,
    periodo: PeriodoPainel,
    inicioParam: string | undefined,
    fimParam: string | undefined,
  ): Promise<ProdutividadeResumo> {
    const { inicio, fim } = this.resolverIntervalo(periodo, inicioParam, fimParam);
    const dias = Math.max(1, (fim.getTime() - inicio.getTime()) / DIA_MS);

    const [entregasEHoras, horasParada, equipe] = await Promise.all([
      this.buscarEntregasEHoras(oficinaId, inicio, fim),
      this.somarHorasParada(oficinaId, inicio, fim),
      this.buscarEquipeProdutividade(oficinaId, inicio, fim),
    ]);

    return {
      periodo,
      inicio: inicio.toISOString(),
      fim: fim.toISOString(),
      osPorDia: entregasEHoras.qtdEntregues / dias,
      tempoMedioHoras: entregasEHoras.tempoMedioHoras,
      horasParada,
      equipe,
    };
  }

  private async buscarEntregasEHoras(oficinaId: string, inicio: Date, fim: Date): Promise<{ qtdEntregues: number; tempoMedioHoras: number }> {
    const linhas = await this.prisma.$queryRaw<Array<{ qtd_entregues: number; tempo_medio: number }>>(Prisma.sql`
      WITH entregues AS (
        SELECT h.ordem_servico_id
        FROM os_historico h
        JOIN ordens_servico o ON o.id = h.ordem_servico_id
        WHERE h.status_novo = 'ENTREGUE' AND o.oficina_id = ${oficinaId} AND h.criado_em BETWEEN ${inicio} AND ${fim}
      ),
      horas_por_os AS (
        SELECT osv.ordem_servico_id AS os_id,
          SUM(EXTRACT(EPOCH FROM (COALESCE(at.finalizado_em, now()) - at.iniciado_em))) / 3600.0 AS horas
        FROM os_servicos osv
        JOIN apontamentos_tempo at ON at.os_servico_id = osv.id AND at.tipo = 'PRODUTIVO'
        WHERE osv.ordem_servico_id IN (SELECT ordem_servico_id FROM entregues)
        GROUP BY osv.ordem_servico_id
      )
      SELECT COUNT(*)::int AS qtd_entregues, COALESCE(AVG(h.horas), 0)::float8 AS tempo_medio
      FROM entregues e
      LEFT JOIN horas_por_os h ON h.os_id = e.ordem_servico_id
    `);
    return { qtdEntregues: linhas[0]?.qtd_entregues ?? 0, tempoMedioHoras: linhas[0]?.tempo_medio ?? 0 };
  }

  private async somarHorasParada(oficinaId: string, inicio: Date, fim: Date): Promise<number> {
    const resultado = await this.prisma.$queryRaw<Array<{ segundos: number }>>(Prisma.sql`
      SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (COALESCE(at.finalizado_em, now()) - at.iniciado_em))), 0)::float8 AS segundos
      FROM apontamentos_tempo at
      JOIN os_servicos osv ON osv.id = at.os_servico_id
      JOIN ordens_servico o ON o.id = osv.ordem_servico_id
      WHERE at.tipo = 'PARADO' AND o.oficina_id = ${oficinaId} AND at.iniciado_em BETWEEN ${inicio} AND ${fim}
    `);
    return (resultado[0]?.segundos ?? 0) / 3600;
  }

  /**
   * Horas vendidas/apontadas por mecânico no período: "vendidas" soma o tempo
   * previsto (tabela) só dos serviços em que o mecânico de fato apontou tempo
   * produtivo no período — evita contar serviço que ele nunca tocou. Só entram
   * mecânicos com alguma atividade no período (sem linha zerada poluindo a lista).
   */
  private async buscarEquipeProdutividade(oficinaId: string, inicio: Date, fim: Date): Promise<ProdutividadeEquipeItem[]> {
    const linhas = await this.prisma.$queryRaw<
      Array<{ usuario_id: string; nome: string; horas_apontadas: number; horas_vendidas: number; receita: number; custo: number }>
    >(Prisma.sql`
      WITH apontamentos_periodo AS (
        SELECT at.usuario_id, at.os_servico_id, at.iniciado_em, at.finalizado_em, at.tipo
        FROM apontamentos_tempo at
        JOIN os_servicos osv ON osv.id = at.os_servico_id
        JOIN ordens_servico o ON o.id = osv.ordem_servico_id
        WHERE o.oficina_id = ${oficinaId} AND at.iniciado_em BETWEEN ${inicio} AND ${fim}
      ),
      horas_apontadas AS (
        SELECT usuario_id, SUM(EXTRACT(EPOCH FROM (COALESCE(finalizado_em, now()) - iniciado_em))) / 3600.0 AS horas
        FROM apontamentos_periodo WHERE tipo = 'PRODUTIVO'
        GROUP BY usuario_id
      ),
      servicos_trabalhados AS (
        SELECT DISTINCT usuario_id, os_servico_id FROM apontamentos_periodo WHERE tipo = 'PRODUTIVO'
      ),
      horas_vendidas AS (
        SELECT st.usuario_id,
          SUM(osv.tempo_previsto_minutos)::float8 / 60 AS horas,
          SUM(osv.valor_cobrado)::float8 AS receita
        FROM servicos_trabalhados st
        JOIN os_servicos osv ON osv.id = st.os_servico_id
        GROUP BY st.usuario_id
      ),
      custo_mao_obra AS (
        SELECT ap.usuario_id, SUM(
          EXTRACT(EPOCH FROM (COALESCE(ap.finalizado_em, now()) - ap.iniciado_em)) / 3600.0 * COALESCE(cf.custo_hora, 0)
        )::float8 AS custo
        FROM apontamentos_periodo ap
        LEFT JOIN LATERAL (
          SELECT
            (
              salario_base * (1 + encargos_pct / 100 + provisao_ferias_pct / 100 + provisao_decimo_pct / 100)
              + beneficios_mensais + outros_custos_mensais
            ) / NULLIF(horas_produtivas_mes, 0) AS custo_hora
          FROM custos_funcionario cf2
          WHERE cf2.usuario_id = ap.usuario_id
            AND cf2.vigencia_inicio <= ap.iniciado_em
            AND (cf2.vigencia_fim IS NULL OR cf2.vigencia_fim > ap.iniciado_em)
          ORDER BY cf2.vigencia_inicio DESC
          LIMIT 1
        ) cf ON true
        WHERE ap.tipo = 'PRODUTIVO'
        GROUP BY ap.usuario_id
      )
      SELECT u.id AS usuario_id, u.nome AS nome,
        COALESCE(ha.horas, 0)::float8 AS horas_apontadas,
        COALESCE(hv.horas, 0)::float8 AS horas_vendidas,
        COALESCE(hv.receita, 0)::float8 AS receita,
        COALESCE(cmo.custo, 0)::float8 AS custo
      FROM usuarios u
      LEFT JOIN horas_apontadas ha ON ha.usuario_id = u.id
      LEFT JOIN horas_vendidas hv ON hv.usuario_id = u.id
      LEFT JOIN custo_mao_obra cmo ON cmo.usuario_id = u.id
      WHERE u.oficina_id = ${oficinaId} AND u.role = 'MECANICO' AND u.ativo = true
        AND (ha.horas IS NOT NULL OR hv.horas IS NOT NULL)
      ORDER BY ha.horas DESC NULLS LAST
    `);

    return linhas.map((linha) => {
      const horasApontadas = Number(linha.horas_apontadas);
      const horasVendidas = Number(linha.horas_vendidas);
      const eficienciaPct = horasApontadas > 0 ? (horasVendidas / horasApontadas) * 100 : 0;
      const diferencaHoras = horasApontadas - horasVendidas;
      return {
        usuarioId: linha.usuario_id,
        nome: linha.nome,
        iniciais: this.iniciaisDoNome(linha.nome),
        horasVendidas,
        horasApontadas,
        eficienciaPct,
        lucroGerado: Number(linha.receita) - Number(linha.custo),
        diagnostico:
          eficienciaPct < 85 && diferencaHoras > 0.5
            ? `${diferencaHoras.toFixed(1)}h além do vendido no período — vale revisar o tempo padrão dos serviços ou dar suporte.`
            : null,
      };
    });
  }

  private iniciaisDoNome(nome: string): string {
    const partes = nome.trim().split(/\s+/);
    const primeira = partes[0]?.[0] ?? '';
    const ultima = partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? '') : '';
    return (primeira + ultima).toUpperCase();
  }
}
