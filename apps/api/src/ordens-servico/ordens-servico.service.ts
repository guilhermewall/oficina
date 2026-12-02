import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  FAMILIA_POR_STATUS,
  ORDEM_SERVICO_STATUS_LABELS,
  type AuditoriaEventoResumo,
  type AuditoriaResumo,
} from '@oficina/shared';
import {
  AlertaTipo,
  OrdemServicoStatus,
  OSAvariaOrigem,
  OSMidiaTipo,
  OSServicoPrioridade,
  OSServicoStatus,
  Prisma,
  Role,
} from '@prisma/client';
import { normalizePlaca } from '@oficina/shared';
import { AlertasService } from '../alertas/alertas.service';
import { AuditoriaFinanceiraService } from '../auditoria-financeira/auditoria-financeira.service';
import { ClientesService } from '../clientes/clientes.service';
import { PrismaService } from '../prisma/prisma.service';
import { VeiculosService } from '../veiculos/veiculos.service';
import { AtualizarOrdemServicoDto } from './dto/atualizar-ordem-servico.dto';
import { CriarAvariaDto } from './dto/criar-avaria.dto';
import { CriarOrdemServicoDto } from './dto/criar-ordem-servico.dto';
import { CriarOSServicoDto } from './dto/criar-os-servico.dto';
import { DefinirDiagnosticoDto } from './dto/definir-diagnostico.dto';
import { FOTO_ENTRADA_SLOT_CHAVES, MEDIA_RULES } from './media/media.constants';
import { MediaStorageService } from './media/media-storage.service';

const RASCUNHO_JANELA_HORAS = 24;

function formatarReais(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarHoras(totalMinutos: number): string {
  return `${(totalMinutos / 60).toFixed(1).replace('.', ',')}h`;
}

function formatarMinutos(totalMinutos: number): string {
  const horas = Math.floor(totalMinutos / 60);
  const resto = Math.round(totalMinutos % 60);
  return horas > 0
    ? `${horas}h${resto > 0 ? resto.toString().padStart(2, '0') + 'min' : ''}`
    : `${resto}min`;
}

type EventoParcial = Pick<
  AuditoriaEventoResumo,
  'id' | 'tipo' | 'categoria' | 'descricao' | 'usuarioNome' | 'criadoEm'
> &
  Partial<
    Pick<
      AuditoriaEventoResumo,
      | 'usuarioRole'
      | 'finalizadoEm'
      | 'motivo'
      | 'duracaoMinutos'
      | 'midiaUrl'
      | 'destaque'
    >
  >;

function completarEvento(e: EventoParcial): AuditoriaEventoResumo {
  return {
    usuarioRole: null,
    finalizadoEm: null,
    motivo: null,
    duracaoMinutos: null,
    midiaUrl: null,
    destaque: false,
    ...e,
  };
}

const OS_DETALHE_INCLUDE = {
  veiculo: true,
  cliente: true,
  criadoPor: { select: { nome: true } },
  midias: true,
  avarias: { include: { midias: true } },
  servicos: {
    include: {
      atribuicoes: { where: { removidoEm: null }, include: { usuario: true } },
    },
  },
  diagnostico: { include: { mecanico: true } },
} satisfies Prisma.OrdemServicoInclude;

type OrdemServicoComRelacoes = Prisma.OrdemServicoGetPayload<{
  include: typeof OS_DETALHE_INCLUDE;
}>;

interface ExecucaoAgregada {
  tempoPrevistoSegundos: number;
  tempoProdutivoSegundos: number;
  atrasada: boolean;
  ativo: {
    usuarioId: string;
    usuarioNome: string;
    tipo: 'PRODUTIVO' | 'PARADO';
    desde: string;
    motivoPausaNome: string | null;
  } | null;
  /** Quem mais produziu tempo na OS — usado no card mesmo depois de finalizada (sem apontamento aberto). */
  mecanicoPrincipal: { usuarioId: string; usuarioNome: string } | null;
}

interface MargemAgregada {
  percentual: number | null;
  abaixoDoMinimo: boolean;
  // Nunca expor bruto na resposta HTTP (kanban é visível a qualquer papel, ver
  // listarKanban) — só usado internamente pra calcular impacto da auditoria financeira.
  receitaTotal: number;
  margemMinimaPct: number;
}

@Injectable()
export class OrdensServicoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clientesService: ClientesService,
    private readonly veiculosService: VeiculosService,
    private readonly alertasService: AlertasService,
    private readonly auditoriaFinanceiraService: AuditoriaFinanceiraService,
    private readonly mediaStorageService: MediaStorageService,
  ) {}

  async criar(
    oficinaId: string,
    criadoPorId: string,
    dto: CriarOrdemServicoDto,
  ) {
    const os = await this.prisma.$transaction(async (tx) => {
      const cliente = await this.clientesService.upsertParaOS(
        {
          oficinaId,
          id: dto.cliente.id,
          nome: dto.cliente.nome,
          telefone: dto.cliente.telefone,
        },
        tx,
      );

      const veiculo = await this.veiculosService.upsertParaOS(
        {
          oficinaId,
          clienteId: cliente.id,
          veiculoId: dto.veiculoId,
          placa: dto.placa,
          marca: dto.veiculo?.marca,
          modelo: dto.veiculo?.modelo,
          ano: dto.veiculo?.ano,
          motorizacao: dto.veiculo?.motorizacao,
          combustivel: dto.veiculo?.combustivel,
        },
        tx,
      );

      const criada = await tx.ordemServico.create({
        data: {
          oficinaId,
          clienteId: cliente.id,
          veiculoId: veiculo.id,
          criadoPorId,
          kmEntrada: dto.kmEntrada,
          combustivelEntrada: dto.combustivelEntrada,
          reclamacaoCliente: dto.reclamacaoCliente,
        },
        include: OS_DETALHE_INCLUDE,
      });

      await tx.oSHistorico.create({
        data: {
          ordemServicoId: criada.id,
          statusAnterior: null,
          statusNovo: criada.status,
          alteradoPorId: criadoPorId,
        },
      });

      return criada;
    });

    return this.toDetalhe(os);
  }

  async buscarDetalhe(id: string, oficinaId: string) {
    const os = await this.prisma.ordemServico.findFirst({
      where: { id, oficinaId },
      include: OS_DETALHE_INCLUDE,
    });
    if (!os) {
      throw new NotFoundException('Ordem de serviço não encontrada');
    }
    return this.toDetalhe(os);
  }

  async rascunhoAberto(oficinaId: string, usuarioId: string) {
    const desde = new Date(Date.now() - RASCUNHO_JANELA_HORAS * 60 * 60 * 1000);
    const os = await this.prisma.ordemServico.findFirst({
      where: {
        oficinaId,
        criadoPorId: usuarioId,
        confirmadaEm: null,
        createdAt: { gte: desde },
      },
      orderBy: { createdAt: 'desc' },
      include: OS_DETALHE_INCLUDE,
    });
    return os ? this.toDetalhe(os) : null;
  }

  async atualizar(
    id: string,
    oficinaId: string,
    dto: AtualizarOrdemServicoDto,
  ) {
    await this.garantirExiste(id, oficinaId);
    const os = await this.prisma.ordemServico.update({
      where: { id },
      data: dto,
      include: OS_DETALHE_INCLUDE,
    });
    return this.toDetalhe(os);
  }

  /**
   * Único ponto do sistema autorizado a mudar `OrdemServico.status` — grava
   * `OSHistorico` e atualiza `statusDesde` na mesma transação. `usuarioId`
   * null significa transição automática (disparada pela máquina de estados
   * de apontamento de tempo, não por uma ação manual do usuário).
   */
  async mudarStatus(
    id: string,
    oficinaId: string,
    novoStatus: OrdemServicoStatus,
    usuarioId: string | null,
    observacao?: string,
  ) {
    const mudou = await this.prisma.$transaction(async (tx) => {
      const os = await tx.ordemServico.findFirst({
        where: { id, oficinaId },
        select: {
          status: true,
          numero: true,
          veiculo: { select: { placa: true } },
          servicos: {
            select: {
              status: true,
              atribuicoes: {
                where: { removidoEm: null },
                select: { id: true },
              },
            },
          },
          diagnostico: { select: { mecanicoId: true, comentario: true } },
        },
      });
      if (!os) {
        throw new NotFoundException('Ordem de serviço não encontrada');
      }
      if (os.status === novoStatus) {
        return null;
      }

      if (novoStatus === OrdemServicoStatus.APROVADO) {
        const temAssinatura = await tx.oSMidia.findFirst({
          where: { ordemServicoId: id, tipo: OSMidiaTipo.ASSINATURA_APROVACAO },
          select: { id: true },
        });
        if (!temAssinatura) {
          throw new BadRequestException(
            'Colete a assinatura do cliente aprovando o orçamento antes de avançar',
          );
        }
      }

      this.validarTransicaoStatus(novoStatus, os.servicos, os.diagnostico);

      await tx.ordemServico.update({
        where: { id },
        data: { status: novoStatus, statusDesde: new Date() },
      });
      await tx.oSHistorico.create({
        data: {
          ordemServicoId: id,
          statusAnterior: os.status,
          statusNovo: novoStatus,
          alteradoPorId: usuarioId,
          observacao,
        },
      });

      return { numero: os.numero, placa: os.veiculo.placa };
    });

    if (mudou && novoStatus === OrdemServicoStatus.ENTREGUE) {
      await this.alertasService.criar(
        oficinaId,
        AlertaTipo.ENTREGA,
        id,
        `OS #${mudou.numero} (${mudou.placa}) entregue ao cliente`,
      );

      const margemPorOsId = await this.buscarMargemAgregada([id], oficinaId);
      const margem = margemPorOsId.get(id);
      if (margem) {
        await this.auditoriaFinanceiraService.avaliarMargemOS(
          oficinaId,
          id,
          margem.percentual,
          margem.margemMinimaPct,
          margem.receitaTotal,
        );
      }
    }
  }

  /**
   * Guarda-corpo das transições manuais (botão "Avançar" do Gestor) — as
   * transições automáticas da máquina de apontamento já garantem essas
   * condições na prática, então valem aqui sem risco de travar o fluxo
   * automático (ex: iniciar() só chama EM_EXECUCAO quando o próprio serviço
   * que está sendo iniciado já tem atribuição).
   */
  private validarTransicaoStatus(
    novoStatus: OrdemServicoStatus,
    servicos: Array<{ status: OSServicoStatus; atribuicoes: unknown[] }>,
    diagnostico: { mecanicoId: string; comentario: string | null } | null,
  ) {
    if (novoStatus === 'EM_DIAGNOSTICO' && !diagnostico?.mecanicoId) {
      throw new BadRequestException(
        'Atribua um mecânico para o diagnóstico antes de avançar',
      );
    }

    if (novoStatus === 'ORCAMENTO' && !diagnostico?.comentario?.trim()) {
      throw new BadRequestException(
        'Registre o parecer do diagnóstico antes de avançar para o orçamento',
      );
    }

    if (novoStatus === 'AGUARDANDO_APROVACAO' && servicos.length === 0) {
      throw new BadRequestException(
        'Adicione ao menos um item ao orçamento antes de enviar para aprovação',
      );
    }

    if (
      (novoStatus === 'AGUARDANDO_PECAS' || novoStatus === 'EM_EXECUCAO') &&
      !servicos.some((s) => s.atribuicoes.length > 0)
    ) {
      throw new BadRequestException(
        'Atribua um mecânico a pelo menos um serviço antes de avançar',
      );
    }

    if (
      (novoStatus === 'EM_TESTE' || novoStatus === 'FINALIZADO') &&
      servicos.length > 0 &&
      servicos.some((s) => s.status !== 'CONCLUIDO')
    ) {
      throw new BadRequestException('Existem serviços não concluídos nesta OS');
    }
  }

  /**
   * Atribuir/registrar diagnóstico — 1:1 por OS. Gestor/Proprietário atribuem
   * o mecânico (e podem reatribuir, o que reseta o comentário anterior); o
   * mecânico atribuído só pode editar o próprio comentário, nunca reatribuir.
   */
  async definirDiagnostico(
    id: string,
    oficinaId: string,
    ator: { id: string; role: Role },
    dto: DefinirDiagnosticoDto,
  ) {
    await this.garantirExiste(id, oficinaId);
    const existente = await this.prisma.oSDiagnostico.findUnique({
      where: { ordemServicoId: id },
    });

    if (ator.role === Role.MECANICO) {
      if (!existente || existente.mecanicoId !== ator.id) {
        throw new ForbiddenException(
          'Você não está atribuído ao diagnóstico desta OS',
        );
      }
      if (dto.mecanicoId && dto.mecanicoId !== ator.id) {
        throw new BadRequestException(
          'Mecânico não pode reatribuir o diagnóstico a outra pessoa',
        );
      }
      const atualizado = await this.prisma.oSDiagnostico.update({
        where: { ordemServicoId: id },
        data: { comentario: dto.comentario },
        include: { mecanico: true },
      });
      return this.toDiagnosticoResumo(atualizado);
    }

    if (!dto.mecanicoId) {
      throw new BadRequestException(
        'Informe o mecânico responsável pelo diagnóstico',
      );
    }
    const mecanico = await this.prisma.usuario.findFirst({
      where: {
        id: dto.mecanicoId,
        oficinaId,
        role: Role.MECANICO,
        ativo: true,
      },
    });
    if (!mecanico) {
      throw new BadRequestException(
        'Usuário informado não é um mecânico ativo desta oficina',
      );
    }

    const mantemComentario = existente?.mecanicoId === dto.mecanicoId;
    const atualizado = await this.prisma.oSDiagnostico.upsert({
      where: { ordemServicoId: id },
      update: {
        mecanicoId: dto.mecanicoId,
        atribuidoPorId: ator.id,
        comentario:
          dto.comentario !== undefined
            ? dto.comentario
            : mantemComentario
              ? (existente?.comentario ?? null)
              : null,
      },
      create: {
        ordemServicoId: id,
        mecanicoId: dto.mecanicoId,
        atribuidoPorId: ator.id,
        comentario: dto.comentario,
      },
      include: { mecanico: true },
    });
    return this.toDiagnosticoResumo(atualizado);
  }

  /** Tela do Mecânico: OS's aguardando o parecer dele (ainda sem OSServico — isso só existe depois do orçamento). */
  async listarDiagnosticosAtribuidos(oficinaId: string, mecanicoId: string) {
    const diagnosticos = await this.prisma.oSDiagnostico.findMany({
      where: {
        mecanicoId,
        ordemServico: {
          oficinaId,
          status: {
            in: [
              OrdemServicoStatus.AGUARDANDO_DIAGNOSTICO,
              OrdemServicoStatus.EM_DIAGNOSTICO,
            ],
          },
        },
      },
      include: { ordemServico: { include: { veiculo: true, cliente: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return diagnosticos.map((d) => ({
      ordemServicoId: d.ordemServicoId,
      ordemServicoNumero: d.ordemServico.numero,
      veiculo: {
        id: d.ordemServico.veiculo.id,
        placa: d.ordemServico.veiculo.placa,
        marca: d.ordemServico.veiculo.marca,
        modelo: d.ordemServico.veiculo.modelo,
        ano: d.ordemServico.veiculo.ano,
        motorizacao: d.ordemServico.veiculo.motorizacao,
        combustivel: d.ordemServico.veiculo.combustivel,
      },
      cliente: {
        id: d.ordemServico.cliente.id,
        nome: d.ordemServico.cliente.nome,
        telefone: d.ordemServico.cliente.telefone,
      },
      status: d.ordemServico.status,
      comentario: d.comentario,
    }));
  }

  private toDiagnosticoResumo(d: {
    mecanicoId: string;
    mecanico: { nome: string };
    comentario: string | null;
  }) {
    return {
      mecanicoId: d.mecanicoId,
      mecanicoNome: d.mecanico.nome,
      comentario: d.comentario,
    };
  }

  /**
   * Linha do tempo completa da OS — reconstruída a partir das tabelas que já existem
   * (OSHistorico, OSDiagnostico, OSServico, OSServicoAtribuicao, ApontamentoTempo, OSMidia,
   * OSPeca/OSPecaCotacao), sem tabela nova. Algumas etapas do fluxo de peças (cotar, aprovar
   * compra, receber, cobrar) ainda não registram "quem fez" no schema — usuarioNome vem null.
   */
  async listarAuditoria(
    id: string,
    oficinaId: string,
  ): Promise<AuditoriaResumo> {
    const os = await this.prisma.ordemServico.findFirst({
      where: { id, oficinaId },
      select: { createdAt: true },
    });
    if (!os) {
      throw new NotFoundException('Ordem de serviço não encontrada');
    }

    const [
      historico,
      diagnostico,
      servicos,
      atribuicoes,
      apontamentos,
      midias,
      pecas,
    ] = await Promise.all([
      this.prisma.oSHistorico.findMany({
        where: { ordemServicoId: id },
        include: { alteradoPor: true },
      }),
      this.prisma.oSDiagnostico.findUnique({
        where: { ordemServicoId: id },
        include: { mecanico: true, atribuidoPor: true },
      }),
      this.prisma.oSServico.findMany({
        where: { ordemServicoId: id },
        include: { criadoPor: true },
      }),
      this.prisma.oSServicoAtribuicao.findMany({
        where: { osServico: { ordemServicoId: id } },
        include: { usuario: true, atribuidoPor: true, osServico: true },
      }),
      this.prisma.apontamentoTempo.findMany({
        where: { osServico: { ordemServicoId: id } },
        include: { usuario: true, motivoPausa: true },
        orderBy: { iniciadoEm: 'asc' },
      }),
      this.prisma.oSMidia.findMany({
        where: { ordemServicoId: id },
        include: { criadoPor: true },
      }),
      this.prisma.oSPeca.findMany({
        where: { ordemServicoId: id },
        include: {
          peca: true,
          solicitadoPor: true,
          aplicadoPor: true,
          fornecedorEscolhido: true,
          cotacoes: { include: { fornecedor: true } },
        },
      }),
    ]);

    const servicosPorId = new Map(servicos.map((s) => [s.id, s]));
    const eventos: AuditoriaEventoResumo[] = [];

    for (const h of historico) {
      eventos.push(
        completarEvento({
          id: `historico-${h.id}`,
          tipo: 'STATUS_ALTERADO',
          categoria: 'geral',
          descricao: h.statusAnterior
            ? `Status alterado de "${ORDEM_SERVICO_STATUS_LABELS[h.statusAnterior]}" para "${ORDEM_SERVICO_STATUS_LABELS[h.statusNovo]}"${h.observacao ? ` — ${h.observacao}` : ''}`
            : `OS criada com status "${ORDEM_SERVICO_STATUS_LABELS[h.statusNovo]}"`,
          usuarioNome: h.alteradoPor?.nome ?? null,
          usuarioRole: h.alteradoPor?.role ?? null,
          criadoEm: h.criadoEm.toISOString(),
        }),
      );
    }

    if (diagnostico) {
      eventos.push(
        completarEvento({
          id: `diagnostico-${diagnostico.id}`,
          tipo: 'DIAGNOSTICO_ATRIBUIDO',
          categoria: 'geral',
          descricao: `Diagnóstico atribuído a ${diagnostico.mecanico.nome}`,
          usuarioNome: diagnostico.atribuidoPor.nome,
          usuarioRole: diagnostico.atribuidoPor.role,
          criadoEm: diagnostico.createdAt.toISOString(),
        }),
      );
      if (diagnostico.comentario) {
        eventos.push(
          completarEvento({
            id: `diagnostico-concluido-${diagnostico.id}`,
            tipo: 'DIAGNOSTICO_CONCLUIDO',
            categoria: 'geral',
            descricao: 'Diagnóstico concluído',
            usuarioNome: diagnostico.mecanico.nome,
            usuarioRole: diagnostico.mecanico.role,
            criadoEm: diagnostico.updatedAt.toISOString(),
            motivo: diagnostico.comentario,
          }),
        );
      }
    }

    for (const s of servicos) {
      eventos.push(
        completarEvento({
          id: `servico-criado-${s.id}`,
          tipo: 'SERVICO_CRIADO',
          categoria: 'dinheiro',
          descricao: `Serviço "${s.descricao}" adicionado ao orçamento — ${formatarReais(Number(s.valorCobrado))} · ${formatarMinutos(s.tempoPrevistoMinutos)} previstos`,
          usuarioNome: s.criadoPor.nome,
          usuarioRole: s.criadoPor.role,
          criadoEm: s.createdAt.toISOString(),
        }),
      );
    }

    for (const a of atribuicoes) {
      eventos.push(
        completarEvento({
          id: `atribuicao-${a.id}`,
          tipo: 'SERVICO_ATRIBUIDO',
          categoria: 'tempo',
          descricao: `${a.usuario.nome} atribuído ao serviço "${a.osServico.descricao}"`,
          usuarioNome: a.atribuidoPor.nome,
          usuarioRole: a.atribuidoPor.role,
          criadoEm: a.createdAt.toISOString(),
        }),
      );
      if (a.removidoEm) {
        eventos.push(
          completarEvento({
            id: `atribuicao-removida-${a.id}`,
            tipo: 'SERVICO_ATRIBUICAO_REMOVIDA',
            categoria: 'tempo',
            descricao: `${a.usuario.nome} removido do serviço "${a.osServico.descricao}"`,
            usuarioNome: null,
            criadoEm: a.removidoEm.toISOString(),
          }),
        );
      }
    }

    const apontamentosPorServico = new Map<string, typeof apontamentos>();
    for (const a of apontamentos) {
      const lista = apontamentosPorServico.get(a.osServicoId) ?? [];
      lista.push(a);
      apontamentosPorServico.set(a.osServicoId, lista);
    }

    for (const [osServicoId, lista] of apontamentosPorServico) {
      const servico = servicosPorId.get(osServicoId);
      const nomeServico = servico ? `: "${servico.descricao}"` : '';
      const totalProdutivoMinutos = Math.round(
        lista
          .filter((item) => item.tipo === 'PRODUTIVO')
          .reduce(
            (soma, item) =>
              soma +
              ((item.finalizadoEm ?? new Date()).getTime() -
                item.iniciadoEm.getTime()) /
                60000,
            0,
          ),
      );

      lista.forEach((a, indice) => {
        if (a.tipo === 'PARADO') {
          eventos.push(
            completarEvento({
              id: `apontamento-${a.id}`,
              tipo: 'SERVICO_PAUSADO',
              categoria: 'tempo',
              descricao: `Parada${nomeServico}${a.motivoPausa ? ` — ${a.motivoPausa.nome}` : ''}`,
              usuarioNome: a.usuario.nome,
              usuarioRole: a.usuario.role,
              criadoEm: a.iniciadoEm.toISOString(),
              finalizadoEm: a.finalizadoEm
                ? a.finalizadoEm.toISOString()
                : null,
              motivo: a.motivoPausa?.nome ?? a.observacao ?? null,
              destaque: true,
            }),
          );
          return;
        }

        const ehInicio = indice === 0;
        eventos.push(
          completarEvento({
            id: `apontamento-${a.id}`,
            tipo: ehInicio ? 'SERVICO_INICIADO' : 'SERVICO_RETOMADO',
            categoria: 'tempo',
            descricao: `${ehInicio ? 'Serviço iniciado' : 'Serviço retomado'}${nomeServico}`,
            usuarioNome: a.usuario.nome,
            usuarioRole: a.usuario.role,
            criadoEm: a.iniciadoEm.toISOString(),
          }),
        );

        const ehUltima = indice === lista.length - 1;
        if (ehUltima && servico?.status === 'CONCLUIDO' && a.finalizadoEm) {
          eventos.push(
            completarEvento({
              id: `apontamento-fim-${a.id}`,
              tipo: 'SERVICO_FINALIZADO',
              categoria: 'tempo',
              descricao: `Serviço concluído${nomeServico} — ${formatarMinutos(totalProdutivoMinutos)} gasto${servico ? ` (${formatarMinutos(servico.tempoPrevistoMinutos)} previsto)` : ''}`,
              usuarioNome: a.usuario.nome,
              usuarioRole: a.usuario.role,
              criadoEm: a.finalizadoEm.toISOString(),
              duracaoMinutos: totalProdutivoMinutos,
            }),
          );
        }
      });
    }

    for (const m of midias) {
      const base = {
        usuarioNome: m.criadoPor.nome,
        usuarioRole: m.criadoPor.role,
        criadoEm: m.createdAt.toISOString(),
        midiaUrl: m.url,
      };
      switch (m.tipo) {
        case OSMidiaTipo.ASSINATURA_APROVACAO:
          eventos.push(
            completarEvento({
              id: `midia-${m.id}`,
              tipo: 'ASSINATURA_APROVACAO_COLETADA',
              categoria: 'dinheiro',
              descricao: 'Assinatura de aprovação do cliente coletada',
              ...base,
            }),
          );
          break;
        case OSMidiaTipo.ASSINATURA_ENTRADA:
          eventos.push(
            completarEvento({
              id: `midia-${m.id}`,
              tipo: 'ASSINATURA_ENTRADA_COLETADA',
              categoria: 'geral',
              descricao: 'Vistoria de entrada assinada',
              ...base,
            }),
          );
          break;
        case OSMidiaTipo.FOTO_ENTRADA:
          eventos.push(
            completarEvento({
              id: `midia-${m.id}`,
              tipo: 'FOTO_ADICIONADA',
              categoria: 'geral',
              descricao: `Foto de entrada adicionada${m.slot ? ` (${m.slot})` : ''}`,
              ...base,
            }),
          );
          break;
        case OSMidiaTipo.FOTO_AVARIA:
          eventos.push(
            completarEvento({
              id: `midia-${m.id}`,
              tipo: 'FOTO_ADICIONADA',
              categoria: 'geral',
              descricao: 'Foto de avaria adicionada',
              ...base,
            }),
          );
          break;
        case OSMidiaTipo.VIDEO_ENTRADA:
          eventos.push(
            completarEvento({
              id: `midia-${m.id}`,
              tipo: 'VIDEO_ADICIONADO',
              categoria: 'geral',
              descricao: 'Vídeo de entrada gravado',
              ...base,
            }),
          );
          break;
        case OSMidiaTipo.AUDIO_RECLAMACAO:
          eventos.push(
            completarEvento({
              id: `midia-${m.id}`,
              tipo: 'AUDIO_ADICIONADO',
              categoria: 'geral',
              descricao: 'Áudio da reclamação gravado',
              ...base,
            }),
          );
          break;
      }
    }

    for (const p of pecas) {
      const nomePeca = p.peca?.nome ?? p.descricaoAvulsa ?? 'Peça avulsa';

      eventos.push(
        completarEvento({
          id: `peca-solicitada-${p.id}`,
          tipo: 'PECA_SOLICITADA',
          categoria: 'pecas',
          descricao: `Peça "${nomePeca}" solicitada`,
          usuarioNome: p.solicitadoPor.nome,
          usuarioRole: p.solicitadoPor.role,
          criadoEm: p.createdAt.toISOString(),
        }),
      );

      for (const c of p.cotacoes) {
        eventos.push(
          completarEvento({
            id: `peca-cotacao-${c.id}`,
            tipo: 'PECA_COTACAO_ADICIONADA',
            categoria: 'pecas',
            descricao: `Cotação de ${c.fornecedor.nome} adicionada para "${nomePeca}" (${formatarReais(Number(c.preco))})`,
            usuarioNome: null,
            criadoEm: c.criadoEm.toISOString(),
          }),
        );
      }

      if (p.compradoEm) {
        eventos.push(
          completarEvento({
            id: `peca-comprada-${p.id}`,
            tipo: 'PECA_COMPRA_APROVADA',
            categoria: 'pecas',
            descricao: `Compra de "${nomePeca}" aprovada — fornecedor ${p.fornecedorEscolhido?.nome ?? '—'}`,
            usuarioNome: null,
            criadoEm: p.compradoEm.toISOString(),
          }),
        );
      }

      if (p.recebidoEm) {
        eventos.push(
          completarEvento({
            id: `peca-recebida-${p.id}`,
            tipo: 'PECA_RECEBIDA',
            categoria: 'pecas',
            descricao: `Peça "${nomePeca}" recebida`,
            usuarioNome: null,
            criadoEm: p.recebidoEm.toISOString(),
          }),
        );
      }

      if (p.aplicadoEm) {
        eventos.push(
          completarEvento({
            id: `peca-aplicada-${p.id}`,
            tipo: 'PECA_APLICADA',
            categoria: 'pecas',
            descricao: `Peça "${nomePeca}" aplicada na OS`,
            usuarioNome: p.aplicadoPor?.nome ?? null,
            usuarioRole: p.aplicadoPor?.role ?? null,
            criadoEm: p.aplicadoEm.toISOString(),
          }),
        );
      }

      if (p.cobradoEm) {
        eventos.push(
          completarEvento({
            id: `peca-cobrada-${p.id}`,
            tipo: 'PECA_COBRADA',
            categoria: 'dinheiro',
            descricao: `Peça "${nomePeca}" cobrada do cliente`,
            usuarioNome: null,
            criadoEm: p.cobradoEm.toISOString(),
          }),
        );
      }
    }

    eventos.sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));

    return {
      resumo: this.gerarResumoTimelineRegras(os.createdAt, eventos),
      eventos,
    };
  }

  /** Texto gerado por regras (não é LLM ainda — ver plano de IA mapeado para depois). */
  private gerarResumoTimelineRegras(
    criadaEm: Date,
    eventos: AuditoriaEventoResumo[],
  ): string {
    const dias = Math.max(
      1,
      Math.floor((Date.now() - criadaEm.getTime()) / (1000 * 60 * 60 * 24)),
    );
    const paradas = eventos.filter((e) => e.tipo === 'SERVICO_PAUSADO');
    const abertura = `Carro há ${dias} dia${dias === 1 ? '' : 's'} na oficina.`;

    if (paradas.length === 0) {
      return `${abertura} Nenhuma parada registrada até agora.`;
    }

    const minutosParados = paradas.reduce((soma, p) => {
      const fim = p.finalizadoEm
        ? new Date(p.finalizadoEm).getTime()
        : Date.now();
      return soma + (fim - new Date(p.criadoEm).getTime()) / (1000 * 60);
    }, 0);

    const contagemPorMotivo = new Map<string, number>();
    for (const p of paradas) {
      if (!p.motivo) continue;
      contagemPorMotivo.set(
        p.motivo,
        (contagemPorMotivo.get(p.motivo) ?? 0) + 1,
      );
    }
    const motivoMaisComum = [...contagemPorMotivo.entries()].sort(
      (a, b) => b[1] - a[1],
    )[0]?.[0];

    return `${abertura} O tempo perdido está em ${paradas.length} parada${paradas.length === 1 ? '' : 's'} somando ${formatarHoras(minutosParados)}${motivoMaisComum ? ` — motivo mais comum: ${motivoMaisComum}.` : '.'}`;
  }

  async alterarStatus(
    id: string,
    oficinaId: string,
    novoStatus: OrdemServicoStatus,
    usuarioId: string,
    observacao?: string,
  ) {
    await this.mudarStatus(id, oficinaId, novoStatus, usuarioId, observacao);
    return this.buscarDetalhe(id, oficinaId);
  }

  async adicionarAvaria(id: string, oficinaId: string, dto: CriarAvariaDto) {
    await this.garantirExiste(id, oficinaId);
    return this.prisma.oSAvaria.create({
      data: {
        ordemServicoId: id,
        descricao: dto.descricao,
        origem: dto.origem ?? OSAvariaOrigem.MANUAL,
      },
    });
  }

  async marcarAvaria(
    id: string,
    oficinaId: string,
    avariaId: string,
    usuarioId: string,
  ) {
    await this.garantirExiste(id, oficinaId);
    return this.prisma.oSAvaria.update({
      where: { id: avariaId },
      data: { marcada: true, marcadaEm: new Date(), marcadaPorId: usuarioId },
    });
  }

  /** "Orçamento rápido": item de serviço criado manualmente pelo Gestor dentro da OS. */
  async criarServico(
    id: string,
    oficinaId: string,
    criadoPorId: string,
    dto: CriarOSServicoDto,
  ) {
    await this.garantirExiste(id, oficinaId);
    return this.prisma.oSServico.create({
      data: {
        ordemServicoId: id,
        tipoServicoId: dto.tipoServicoId,
        descricao: dto.descricao,
        tempoPrevistoMinutos: dto.tempoPrevistoMinutos,
        valorCobrado: dto.valorCobrado,
        criadoPorId,
      },
      include: { atribuicoes: { include: { usuario: true } } },
    });
  }

  async uploadMidia(
    id: string,
    oficinaId: string,
    usuarioId: string,
    tipo: OSMidiaTipo,
    slot: string | undefined,
    osAvariaId: string | undefined,
    duracaoSegundos: number | undefined,
    file: Express.Multer.File,
  ) {
    await this.garantirExiste(id, oficinaId);
    this.validarArquivo(tipo, file);

    // Vídeo/áudio/assinatura e cada slot de foto substituem a versão anterior;
    // FOTO_AVARIA sempre soma (várias fotos por avaria).
    if (tipo !== OSMidiaTipo.FOTO_AVARIA) {
      // findFirst (não findUnique): o input gerado pra chave composta não aceita
      // `slot: null` mesmo o campo sendo opcional — ver comentário no schema.
      const anterior = await this.prisma.oSMidia.findFirst({
        where: { ordemServicoId: id, tipo, slot: slot ?? null },
      });
      if (anterior) {
        await this.mediaStorageService.remover(anterior.url);
        await this.prisma.oSMidia.delete({ where: { id: anterior.id } });
      }
    }

    const { url, tamanhoBytes } = await this.mediaStorageService.salvar({
      oficinaId,
      ordemServicoId: id,
      tipoOuSlot: slot ?? tipo,
      mimeType: file.mimetype,
      buffer: file.buffer,
    });

    return this.prisma.oSMidia.create({
      data: {
        ordemServicoId: id,
        osAvariaId,
        tipo,
        slot,
        url,
        mimeType: file.mimetype,
        tamanhoBytes,
        duracaoSegundos,
        criadoPorId: usuarioId,
      },
    });
  }

  async removerMidia(id: string, oficinaId: string, midiaId: string) {
    await this.garantirExiste(id, oficinaId);
    const midia = await this.prisma.oSMidia.findFirst({
      where: { id: midiaId, ordemServicoId: id },
    });
    if (!midia) {
      throw new NotFoundException('Mídia não encontrada');
    }
    await this.mediaStorageService.remover(midia.url);
    await this.prisma.oSMidia.delete({ where: { id: midiaId } });
  }

  async confirmar(id: string, oficinaId: string) {
    const os = await this.prisma.ordemServico.findFirst({
      where: { id, oficinaId },
      include: OS_DETALHE_INCLUDE,
    });
    if (!os) {
      throw new NotFoundException('Ordem de serviço não encontrada');
    }

    const slotsPresentes = new Set(
      os.midias
        .filter((m) => m.tipo === OSMidiaTipo.FOTO_ENTRADA)
        .map((m) => m.slot),
    );
    const slotsFaltando = FOTO_ENTRADA_SLOT_CHAVES.filter(
      (slot) => !slotsPresentes.has(slot),
    );
    if (slotsFaltando.length > 0) {
      throw new BadRequestException(
        `Fotos obrigatórias faltando: ${slotsFaltando.join(', ')}`,
      );
    }
    if (!os.midias.some((m) => m.tipo === OSMidiaTipo.VIDEO_ENTRADA)) {
      throw new BadRequestException('Vídeo 360° obrigatório');
    }
    if (!os.midias.some((m) => m.tipo === OSMidiaTipo.ASSINATURA_ENTRADA)) {
      throw new BadRequestException('Assinatura do cliente obrigatória');
    }

    const confirmada = await this.prisma.ordemServico.update({
      where: { id },
      data: { confirmadaEm: new Date() },
      include: OS_DETALHE_INCLUDE,
    });

    await this.alertasService.criar(
      oficinaId,
      AlertaTipo.ENTRADA_VEICULO,
      confirmada.id,
      `Veículo ${confirmada.veiculo.placa} entrou na oficina — OS #${confirmada.numero}`,
    );

    return this.toDetalhe(confirmada);
  }

  async listarKanban(
    oficinaId: string,
    statuses: OrdemServicoStatus[] | undefined,
    incluirRascunhos: boolean,
  ) {
    const ordens = await this.prisma.ordemServico.findMany({
      where: {
        oficinaId,
        status: statuses && statuses.length > 0 ? { in: statuses } : undefined,
        confirmadaEm: incluirRascunhos ? undefined : { not: null },
      },
      include: { veiculo: true, cliente: true },
      orderBy: { createdAt: 'desc' },
    });

    const ordensFinalizacao = ordens.filter(
      (os) => FAMILIA_POR_STATUS[os.status] === 'FINALIZACAO',
    );
    // Tempo/mecânico aparece no card tanto em execução (ao vivo) quanto já finalizado (resumo estático).
    const idsComTempo = ordens
      .filter(
        (os) =>
          FAMILIA_POR_STATUS[os.status] === 'EXECUCAO' ||
          FAMILIA_POR_STATUS[os.status] === 'FINALIZACAO',
      )
      .map((os) => os.id);

    const idsExecucao = ordens
      .filter((os) => FAMILIA_POR_STATUS[os.status] === 'EXECUCAO')
      .map((os) => os.id);

    const [
      execucaoPorOsId,
      prioridadePorOsId,
      finalizadoPorPorOsId,
      margemPorOsId,
    ] = await Promise.all([
      idsComTempo.length > 0
        ? this.buscarTempoAgregado(idsComTempo, oficinaId)
        : new Map(),
      this.buscarPrioridadeMaxima(ordens.map((os) => os.id)),
      this.buscarAlteradoPorStatusAtual(ordensFinalizacao),
      idsExecucao.length > 0
        ? this.buscarMargemAgregada(idsExecucao, oficinaId)
        : new Map<string, MargemAgregada>(),
    ]);

    const agrupado: Partial<Record<OrdemServicoStatus, unknown[]>> = {};
    for (const os of ordens) {
      const margemAgregada = margemPorOsId.get(os.id);
      const resumo = {
        ...this.toResumo(os),
        execucao: execucaoPorOsId.get(os.id),
        prioridade: prioridadePorOsId.get(os.id) ?? null,
        finalizadoPorNome: finalizadoPorPorOsId.get(os.id) ?? null,
        // Nunca espalhar o MargemAgregada inteiro aqui — carrega receitaTotal
        // bruta, que nenhum papel além de Gestor/Proprietário deve ver.
        margem: margemAgregada
          ? {
              percentual: margemAgregada.percentual,
              abaixoDoMinimo: margemAgregada.abaixoDoMinimo,
            }
          : null,
      };
      (agrupado[os.status] ??= []).push(resumo);
    }
    return agrupado;
  }

  /** Maior prioridade entre as atribuições ativas de qualquer serviço da OS (1 query em lote). */
  private async buscarPrioridadeMaxima(
    ordemServicoIds: string[],
  ): Promise<Map<string, OSServicoPrioridade>> {
    if (ordemServicoIds.length === 0) {
      return new Map();
    }

    const atribuicoes = await this.prisma.oSServicoAtribuicao.findMany({
      where: {
        removidoEm: null,
        osServico: { ordemServicoId: { in: ordemServicoIds } },
      },
      select: {
        prioridade: true,
        osServico: { select: { ordemServicoId: true } },
      },
    });

    const RANK: Record<OSServicoPrioridade, number> = {
      BAIXA: 0,
      NORMAL: 1,
      ALTA: 2,
      URGENTE: 3,
    };
    const resultado = new Map<string, OSServicoPrioridade>();
    for (const atribuicao of atribuicoes) {
      const osId = atribuicao.osServico.ordemServicoId;
      const atual = resultado.get(osId);
      if (!atual || RANK[atribuicao.prioridade] > RANK[atual]) {
        resultado.set(osId, atribuicao.prioridade);
      }
    }
    return resultado;
  }

  /**
   * Nome de quem fez a OS entrar no status atual (só família FINALIZACAO —
   * "Concluído por"/"Entregue por" no card). Usa o `OSHistorico` já gravado
   * por `mudarStatus()`, sem precisar de coluna nova.
   */
  private async buscarAlteradoPorStatusAtual(
    ordens: Array<{ id: string; status: OrdemServicoStatus }>,
  ): Promise<Map<string, string>> {
    if (ordens.length === 0) {
      return new Map();
    }

    const historico = await this.prisma.oSHistorico.findMany({
      where: {
        ordemServicoId: { in: ordens.map((os) => os.id) },
        alteradoPorId: { not: null },
      },
      orderBy: { criadoEm: 'desc' },
      include: { alteradoPor: { select: { nome: true } } },
    });

    const statusAtualPorOsId = new Map(
      ordens.map((os): [string, OrdemServicoStatus] => [os.id, os.status]),
    );
    const resultado = new Map<string, string>();
    for (const linha of historico) {
      if (resultado.has(linha.ordemServicoId)) continue;
      if (
        linha.statusNovo === statusAtualPorOsId.get(linha.ordemServicoId) &&
        linha.alteradoPor
      ) {
        resultado.set(linha.ordemServicoId, linha.alteradoPor.nome);
      }
    }
    return resultado;
  }

  /**
   * Margem real da OS (só família EXECUCAO, ver docs do Corte 2) — receita de
   * serviços + peças aplicadas, menos custo de mão de obra (hora produtiva ×
   * custo/hora vigente do mecânico na data do apontamento) e custo das peças
   * aplicadas. Nunca devolve o custo/hora bruto, só o percentual final — nem
   * pro Gestor: essa é a única informação de custo de funcionário que sai
   * desta API.
   */
  private async buscarMargemAgregada(
    ordemServicoIds: string[],
    oficinaId: string,
  ): Promise<Map<string, MargemAgregada>> {
    const linhas = await this.prisma.$queryRaw<
      Array<{
        ordem_servico_id: string;
        receita_servicos: number;
        receita_pecas: number;
        custo_mao_obra: number;
        custo_pecas: number;
      }>
    >(Prisma.sql`
      WITH receita_servicos AS (
        SELECT ordem_servico_id, SUM(valor_cobrado)::float8 AS receita_servicos
        FROM os_servicos
        WHERE ordem_servico_id IN (${Prisma.join(ordemServicoIds)})
        GROUP BY ordem_servico_id
      ),
      pecas_aplicadas AS (
        SELECT
          ordem_servico_id,
          SUM(quantidade * preco_venda_unitario)::float8 AS receita_pecas,
          SUM(quantidade * custo_unitario)::float8 AS custo_pecas
        FROM os_pecas
        WHERE ordem_servico_id IN (${Prisma.join(ordemServicoIds)}) AND status = 'APLICADA'
        GROUP BY ordem_servico_id
      ),
      -- Custo/hora vigente do mecânico na data de CADA apontamento (não o custo atual) —
      -- resolvido via LATERAL JOIN pra respeitar reajustes de salário ao longo do tempo.
      custo_mao_obra AS (
        SELECT
          osv.ordem_servico_id AS ordem_servico_id,
          SUM(
            EXTRACT(EPOCH FROM (COALESCE(at.finalizado_em, now()) - at.iniciado_em)) / 3600.0 * COALESCE(cf.custo_hora, 0)
          )::float8 AS custo_mao_obra
        FROM os_servicos osv
        JOIN apontamentos_tempo at ON at.os_servico_id = osv.id AND at.tipo = 'PRODUTIVO'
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
        WHERE osv.ordem_servico_id IN (${Prisma.join(ordemServicoIds)})
        GROUP BY osv.ordem_servico_id
      )
      SELECT
        rs.ordem_servico_id AS ordem_servico_id,
        rs.receita_servicos AS receita_servicos,
        COALESCE(pa.receita_pecas, 0)::float8 AS receita_pecas,
        COALESCE(cmo.custo_mao_obra, 0)::float8 AS custo_mao_obra,
        COALESCE(pa.custo_pecas, 0)::float8 AS custo_pecas
      FROM receita_servicos rs
      LEFT JOIN pecas_aplicadas pa ON pa.ordem_servico_id = rs.ordem_servico_id
      LEFT JOIN custo_mao_obra cmo ON cmo.ordem_servico_id = rs.ordem_servico_id
    `);

    const config = await this.prisma.oficinaConfiguracao.findUnique({
      where: { oficinaId },
    });
    const margemMinimaPct = Number(config?.margemMinimaGeralPct ?? 0);

    const resultado = new Map<string, MargemAgregada>();
    for (const linha of linhas) {
      const receitaTotal =
        Number(linha.receita_servicos) + Number(linha.receita_pecas);
      const custoTotal =
        Number(linha.custo_mao_obra) + Number(linha.custo_pecas);
      const percentual =
        receitaTotal > 0
          ? ((receitaTotal - custoTotal) / receitaTotal) * 100
          : null;
      resultado.set(linha.ordem_servico_id, {
        percentual,
        abaixoDoMinimo: percentual !== null && percentual < margemMinimaPct,
        receitaTotal,
        margemMinimaPct,
      });
    }
    return resultado;
  }

  /**
   * Agregação em lote (1 query) — nunca 1 query por card, ver docs/ARQUITETURA.md § Controle de tempo.
   * Cobre tanto OS em execução (com intervalo aberto "ao vivo") quanto já finalizadas
   * (resumo estático: tempo total e quem mais produziu, sem intervalo aberto).
   */
  private async buscarTempoAgregado(
    ordemServicoIds: string[],
    oficinaId: string,
  ): Promise<Map<string, ExecucaoAgregada>> {
    const linhas = await this.prisma.$queryRaw<
      Array<{
        ordem_servico_id: string;
        segundos_previstos: number;
        segundos_produtivos: number;
        aberto_desde: Date | null;
        aberto_tipo: 'PRODUTIVO' | 'PARADO' | null;
        aberto_usuario_id: string | null;
        aberto_motivo_pausa_id: string | null;
        principal_usuario_id: string | null;
      }>
    >(Prisma.sql`
      -- CTEs separadas por grão de agregação: "previsto" agrega só os_servicos
      -- (1 linha por OS), "produtivo" agrega os_servicos JOIN apontamentos
      -- (N linhas por OS). Somar as duas coisas numa GROUP BY só faria o JOIN
      -- multiplicar (fan-out) o tempo previsto por apontamento — bug real
      -- encontrado ao testar (tempo previsto dobrava após a 1ª pausa).
      WITH previsto AS (
        SELECT ordem_servico_id, (SUM(tempo_previsto_minutos) * 60)::float8 AS segundos_previstos
        FROM os_servicos
        WHERE ordem_servico_id IN (${Prisma.join(ordemServicoIds)})
        GROUP BY ordem_servico_id
      ),
      produtivo AS (
        SELECT
          osv.ordem_servico_id AS ordem_servico_id,
          COALESCE(SUM(EXTRACT(EPOCH FROM (COALESCE(at.finalizado_em, now()) - at.iniciado_em))) FILTER (WHERE at.tipo = 'PRODUTIVO'), 0)::float8 AS segundos_produtivos,
          MAX(at.iniciado_em) FILTER (WHERE at.finalizado_em IS NULL) AS aberto_desde,
          MAX(at.tipo::text) FILTER (WHERE at.finalizado_em IS NULL) AS aberto_tipo,
          MAX(at.usuario_id) FILTER (WHERE at.finalizado_em IS NULL) AS aberto_usuario_id,
          MAX(at.motivo_pausa_id) FILTER (WHERE at.finalizado_em IS NULL) AS aberto_motivo_pausa_id
        FROM os_servicos osv
        JOIN apontamentos_tempo at ON at.os_servico_id = osv.id
        WHERE osv.ordem_servico_id IN (${Prisma.join(ordemServicoIds)})
        GROUP BY osv.ordem_servico_id
      ),
      -- Quem mais tempo produtivo acumulou na OS (histórico inteiro, não só o intervalo aberto) —
      -- é quem aparece na bolinha do card mesmo depois de finalizada.
      por_usuario AS (
        SELECT
          osv.ordem_servico_id AS ordem_servico_id,
          at.usuario_id AS usuario_id,
          SUM(EXTRACT(EPOCH FROM (COALESCE(at.finalizado_em, now()) - at.iniciado_em)))::float8 AS segundos
        FROM os_servicos osv
        JOIN apontamentos_tempo at ON at.os_servico_id = osv.id
        WHERE osv.ordem_servico_id IN (${Prisma.join(ordemServicoIds)}) AND at.tipo = 'PRODUTIVO'
        GROUP BY osv.ordem_servico_id, at.usuario_id
      ),
      principal AS (
        SELECT DISTINCT ON (ordem_servico_id) ordem_servico_id, usuario_id AS principal_usuario_id
        FROM por_usuario
        ORDER BY ordem_servico_id, segundos DESC
      )
      SELECT
        previsto.ordem_servico_id AS ordem_servico_id,
        previsto.segundos_previstos AS segundos_previstos,
        COALESCE(produtivo.segundos_produtivos, 0)::float8 AS segundos_produtivos,
        produtivo.aberto_desde AS aberto_desde,
        produtivo.aberto_tipo AS aberto_tipo,
        produtivo.aberto_usuario_id AS aberto_usuario_id,
        produtivo.aberto_motivo_pausa_id AS aberto_motivo_pausa_id,
        principal.principal_usuario_id AS principal_usuario_id
      FROM previsto
      LEFT JOIN produtivo ON produtivo.ordem_servico_id = previsto.ordem_servico_id
      LEFT JOIN principal ON principal.ordem_servico_id = previsto.ordem_servico_id
    `);

    const usuarioIds = [
      ...new Set(
        [
          ...linhas.map((l) => l.aberto_usuario_id),
          ...linhas.map((l) => l.principal_usuario_id),
        ].filter((v): v is string => !!v),
      ),
    ];
    const motivoIds = [
      ...new Set(
        linhas
          .map((l) => l.aberto_motivo_pausa_id)
          .filter((v): v is string => !!v),
      ),
    ];

    const [usuarios, motivos] = await Promise.all([
      usuarioIds.length > 0
        ? this.prisma.usuario.findMany({ where: { id: { in: usuarioIds } } })
        : [],
      motivoIds.length > 0
        ? this.prisma.motivoPausa.findMany({
            where: { id: { in: motivoIds }, oficinaId },
          })
        : [],
    ]);
    const nomeUsuario = new Map<string, string>(
      usuarios.map((u): [string, string] => [u.id, u.nome]),
    );
    const nomeMotivo = new Map<string, string>(
      motivos.map((m): [string, string] => [m.id, m.nome]),
    );

    const config = await this.prisma.oficinaConfiguracao.findUnique({
      where: { oficinaId },
    });
    const toleranciaPct = Number(config?.toleranciaDesvioHorasPct ?? 0);

    const resultado = new Map<string, ExecucaoAgregada>();
    for (const linha of linhas) {
      const tempoPrevistoSegundos = Number(linha.segundos_previstos);
      const tempoProdutivoSegundos = Number(linha.segundos_produtivos);
      resultado.set(linha.ordem_servico_id, {
        tempoPrevistoSegundos,
        tempoProdutivoSegundos,
        atrasada:
          tempoProdutivoSegundos >
          tempoPrevistoSegundos * (1 + toleranciaPct / 100),
        ativo:
          linha.aberto_usuario_id && linha.aberto_desde && linha.aberto_tipo
            ? {
                usuarioId: linha.aberto_usuario_id,
                usuarioNome:
                  nomeUsuario.get(linha.aberto_usuario_id) ?? 'Desconhecido',
                tipo: linha.aberto_tipo,
                desde: linha.aberto_desde.toISOString(),
                motivoPausaNome: linha.aberto_motivo_pausa_id
                  ? (nomeMotivo.get(linha.aberto_motivo_pausa_id) ?? null)
                  : null,
              }
            : null,
        mecanicoPrincipal: linha.principal_usuario_id
          ? {
              usuarioId: linha.principal_usuario_id,
              usuarioNome:
                nomeUsuario.get(linha.principal_usuario_id) ?? 'Desconhecido',
            }
          : null,
      });
    }
    return resultado;
  }

  private async garantirExiste(id: string, oficinaId: string) {
    const existe = await this.prisma.ordemServico.findFirst({
      where: { id, oficinaId },
      select: { id: true },
    });
    if (!existe) {
      throw new NotFoundException('Ordem de serviço não encontrada');
    }
  }

  private validarArquivo(tipo: OSMidiaTipo, file: Express.Multer.File) {
    const regra = MEDIA_RULES[tipo];
    if (!regra.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Tipo de arquivo não permitido para ${tipo}: ${file.mimetype}`,
      );
    }
    if (file.size > regra.maxBytes) {
      throw new BadRequestException(
        `Arquivo excede o tamanho máximo para ${tipo}`,
      );
    }
  }

  private toResumo(
    os: Prisma.OrdemServicoGetPayload<{
      include: { veiculo: true; cliente: true };
    }>,
  ) {
    return {
      id: os.id,
      numero: os.numero,
      status: os.status,
      statusDesde: os.statusDesde,
      veiculo: {
        id: os.veiculo.id,
        placa: os.veiculo.placa,
        marca: os.veiculo.marca,
        modelo: os.veiculo.modelo,
        ano: os.veiculo.ano,
        motorizacao: os.veiculo.motorizacao,
        combustivel: os.veiculo.combustivel,
      },
      cliente: {
        id: os.cliente.id,
        nome: os.cliente.nome,
        telefone: os.cliente.telefone,
      },
      kmEntrada: os.kmEntrada,
      createdAt: os.createdAt,
    };
  }

  private toServicoResumo(
    servico: OrdemServicoComRelacoes['servicos'][number],
  ) {
    return {
      id: servico.id,
      ordemServicoId: servico.ordemServicoId,
      descricao: servico.descricao,
      tempoPrevistoMinutos: servico.tempoPrevistoMinutos,
      valorCobrado: Number(servico.valorCobrado),
      status: servico.status,
      atribuicoes: servico.atribuicoes.map((a) => ({
        id: a.id,
        usuarioId: a.usuarioId,
        usuarioNome: a.usuario.nome,
        prioridade: a.prioridade,
        prazo: a.prazo,
      })),
    };
  }

  private async toDetalhe(os: OrdemServicoComRelacoes) {
    const totalOrdensServicoAnteriores = await this.prisma.ordemServico.count({
      where: {
        veiculoId: os.veiculoId,
        confirmadaEm: { not: null },
        id: { not: os.id },
      },
    });

    return {
      ...this.toResumo(os),
      combustivelEntrada: os.combustivelEntrada,
      reclamacaoCliente: os.reclamacaoCliente,
      confirmadaEm: os.confirmadaEm,
      criadoPorNome: os.criadoPor.nome,
      midias: os.midias,
      avarias: os.avarias,
      totalOrdensServicoAnteriores,
      servicos: os.servicos.map((s) => this.toServicoResumo(s)),
      diagnostico: os.diagnostico
        ? this.toDiagnosticoResumo(os.diagnostico)
        : null,
    };
  }
}
