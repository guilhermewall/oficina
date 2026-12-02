import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OSPecaStatus } from '@prisma/client';
import { AuditoriaFinanceiraService } from '../auditoria-financeira/auditoria-financeira.service';
import { PrismaService } from '../prisma/prisma.service';
import { AdicionarCotacaoDto } from './dto/adicionar-cotacao.dto';
import { AplicarPecaDto } from './dto/aplicar-peca.dto';
import { AprovarCompraDto } from './dto/aprovar-compra.dto';
import { SolicitarPecaDto } from './dto/solicitar-peca.dto';

type AbaPecasCompra =
  | 'precisa_acao'
  | 'todas'
  | 'atrasadas'
  | 'solicitada'
  | 'cotada'
  | 'comprada'
  | 'recebida'
  | 'aplicada_nao_cobrada';
const UM_DIA_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class OsPecasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoriaFinanceiraService: AuditoriaFinanceiraService,
  ) {}

  async solicitar(
    ordemServicoId: string,
    oficinaId: string,
    usuarioId: string,
    dto: SolicitarPecaDto,
  ) {
    const os = await this.prisma.ordemServico.findFirst({
      where: { id: ordemServicoId, oficinaId },
      select: { id: true },
    });
    if (!os) {
      throw new NotFoundException('Ordem de serviço não encontrada');
    }
    if (!dto.pecaId && !dto.descricaoAvulsa) {
      throw new BadRequestException('Informe pecaId ou descricaoAvulsa');
    }

    return this.prisma.oSPeca.create({
      data: {
        ordemServicoId,
        pecaId: dto.pecaId,
        descricaoAvulsa: dto.descricaoAvulsa,
        codigoReferencia: dto.codigoReferencia,
        quantidade: dto.quantidade ?? 1,
        solicitadoPorId: usuarioId,
      },
    });
  }

  async adicionarCotacao(
    osPecaId: string,
    oficinaId: string,
    dto: AdicionarCotacaoDto,
  ) {
    const osPeca = await this.garantirOsPecaDaOficina(osPecaId, oficinaId);
    if (
      osPeca.status !== OSPecaStatus.SOLICITADA &&
      osPeca.status !== OSPecaStatus.COTADA
    ) {
      throw new BadRequestException(
        'Só é possível cotar peças nas etapas Solicitada ou Cotada',
      );
    }

    const fornecedor = await this.resolverFornecedor(oficinaId, dto);

    const [cotacao] = await this.prisma.$transaction([
      this.prisma.oSPecaCotacao.create({
        data: {
          osPecaId,
          fornecedorId: fornecedor.id,
          preco: dto.preco,
          prazoHoras: dto.prazoHoras,
        },
      }),
      this.prisma.oSPeca.update({
        where: { id: osPecaId },
        data: { status: OSPecaStatus.COTADA },
      }),
    ]);

    return cotacao;
  }

  async aprovarCompra(
    osPecaId: string,
    oficinaId: string,
    dto: AprovarCompraDto,
  ) {
    const osPeca = await this.garantirOsPecaDaOficina(osPecaId, oficinaId);
    if (osPeca.status !== OSPecaStatus.COTADA) {
      throw new BadRequestException(
        'Só é possível aprovar compra de peças cotadas',
      );
    }

    const cotacao = await this.prisma.oSPecaCotacao.findFirst({
      where: { id: dto.cotacaoId, osPecaId },
    });
    if (!cotacao) {
      throw new BadRequestException('Cotação não encontrada para esta peça');
    }

    const prazoPrometido = new Date(
      Date.now() + (cotacao.prazoHoras ?? 0) * 60 * 60 * 1000,
    );

    return this.prisma.oSPeca.update({
      where: { id: osPecaId },
      data: {
        status: OSPecaStatus.COMPRADA,
        fornecedorEscolhidoId: cotacao.fornecedorId,
        custoUnitario: cotacao.preco,
        prazoPrometido,
        compradoEm: new Date(),
      },
    });
  }

  async receber(osPecaId: string, oficinaId: string) {
    const osPeca = await this.garantirOsPecaDaOficina(osPecaId, oficinaId);
    if (osPeca.status !== OSPecaStatus.COMPRADA) {
      throw new BadRequestException('Só é possível receber peças já compradas');
    }

    return this.prisma.oSPeca.update({
      where: { id: osPecaId },
      data: { status: OSPecaStatus.RECEBIDA, recebidoEm: new Date() },
    });
  }

  async aplicar(
    osPecaId: string,
    oficinaId: string,
    usuarioId: string,
    dto: AplicarPecaDto,
  ) {
    const osPeca = await this.garantirOsPecaDaOficina(osPecaId, oficinaId);
    if (osPeca.status !== OSPecaStatus.RECEBIDA) {
      throw new BadRequestException('Só é possível aplicar peças já recebidas');
    }

    const aplicada = await this.prisma.oSPeca.update({
      where: { id: osPecaId },
      data: {
        status: OSPecaStatus.APLICADA,
        aplicadoEm: new Date(),
        aplicadoPorId: usuarioId,
        precoVendaUnitario: dto.precoVendaUnitario,
      },
    });

    await this.auditoriaFinanceiraService.avaliarMargemPeca(
      oficinaId,
      osPeca.ordemServicoId,
      osPeca.peca?.nome ?? osPeca.descricaoAvulsa ?? 'Peça avulsa',
      Number(osPeca.custoUnitario ?? 0),
      dto.precoVendaUnitario,
      Number(osPeca.quantidade),
    );

    return aplicada;
  }

  async cobrar(osPecaId: string, oficinaId: string) {
    const osPeca = await this.garantirOsPecaDaOficina(osPecaId, oficinaId);
    if (osPeca.status !== OSPecaStatus.APLICADA) {
      throw new BadRequestException('Só é possível cobrar peças já aplicadas');
    }
    if (osPeca.cobradoEm) {
      return osPeca;
    }

    return this.prisma.oSPeca.update({
      where: { id: osPecaId },
      data: { cobradoEm: new Date() },
    });
  }

  /** Agregação da tela "Peças e compras" — 1 query, filtro/derivações em memória (volume baixo por oficina). */
  async listar(oficinaId: string, aba: AbaPecasCompra) {
    const config = await this.prisma.oficinaConfiguracao.findUnique({
      where: { oficinaId },
    });
    const custoOcupacaoDiaria = Number(
      config?.custoOcupacaoDiariaEstimado ?? 0,
    );

    const pecas = await this.prisma.oSPeca.findMany({
      where: { ordemServico: { oficinaId } },
      include: {
        ordemServico: {
          select: { numero: true, veiculo: { select: { placa: true } } },
        },
        peca: { select: { nome: true } },
        fornecedorEscolhido: { select: { nome: true } },
        cotacoes: {
          include: { fornecedor: { select: { nome: true } } },
          orderBy: { preco: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const agora = Date.now();
    const itens = pecas.map((p) => {
      const atrasadaDias =
        p.status === OSPecaStatus.COMPRADA &&
        p.prazoPrometido &&
        p.prazoPrometido.getTime() < agora
          ? Math.floor((agora - p.prazoPrometido.getTime()) / UM_DIA_MS)
          : null;

      return {
        id: p.id,
        ordemServicoId: p.ordemServicoId,
        ordemServicoNumero: p.ordemServico.numero,
        veiculoPlaca: p.ordemServico.veiculo.placa,
        descricao: p.peca?.nome ?? p.descricaoAvulsa ?? 'Peça avulsa',
        codigoReferencia: p.codigoReferencia,
        quantidade: Number(p.quantidade),
        status: p.status,
        cobradoEm: p.cobradoEm,
        custoUnitario:
          p.custoUnitario !== null ? Number(p.custoUnitario) : null,
        precoVendaUnitario:
          p.precoVendaUnitario !== null ? Number(p.precoVendaUnitario) : null,
        fornecedorEscolhidoNome: p.fornecedorEscolhido?.nome ?? null,
        prazoPrometido: p.prazoPrometido,
        atrasadaDias,
        custoOcupacaoEstimado:
          atrasadaDias !== null ? atrasadaDias * custoOcupacaoDiaria : null,
        cotacoes: p.cotacoes.map((c) => ({
          id: c.id,
          fornecedorNome: c.fornecedor.nome,
          preco: Number(c.preco),
          prazoHoras: c.prazoHoras,
        })),
      };
    });

    const contagemPorStatus = {
      solicitada: itens.filter((i) => i.status === OSPecaStatus.SOLICITADA)
        .length,
      cotada: itens.filter((i) => i.status === OSPecaStatus.COTADA).length,
      comprada: itens.filter((i) => i.status === OSPecaStatus.COMPRADA).length,
      recebida: itens.filter((i) => i.status === OSPecaStatus.RECEBIDA).length,
      aplicadaCobrada: itens.filter(
        (i) => i.status === OSPecaStatus.APLICADA && i.cobradoEm,
      ).length,
      aplicadaNaoCobrada: itens.filter(
        (i) => i.status === OSPecaStatus.APLICADA && !i.cobradoEm,
      ).length,
    };

    // Melhor valor disponível em cada etapa: custo já fechado (comprada+) ou a cotação mais barata (cotada).
    const valorTotalEmFluxo = itens.reduce((soma, item) => {
      const valorUnitario = item.custoUnitario ?? item.cotacoes[0]?.preco ?? 0;
      return soma + valorUnitario * item.quantidade;
    }, 0);

    const precisaAcao = (item: (typeof itens)[number]) =>
      item.status === OSPecaStatus.COTADA ||
      (item.status === OSPecaStatus.COMPRADA && item.atrasadaDias !== null) ||
      (item.status === OSPecaStatus.APLICADA && !item.cobradoEm);

    const FILTROS_POR_STATUS: Partial<
      Record<AbaPecasCompra, (item: (typeof itens)[number]) => boolean>
    > = {
      solicitada: (item) => item.status === OSPecaStatus.SOLICITADA,
      cotada: (item) => item.status === OSPecaStatus.COTADA,
      comprada: (item) => item.status === OSPecaStatus.COMPRADA,
      recebida: (item) => item.status === OSPecaStatus.RECEBIDA,
      aplicada_nao_cobrada: (item) =>
        item.status === OSPecaStatus.APLICADA && !item.cobradoEm,
      atrasadas: (item) => item.atrasadaDias !== null,
    };

    const filtroDaAba = FILTROS_POR_STATUS[aba];
    const itensFiltrados =
      aba === 'precisa_acao'
        ? itens.filter((item) => precisaAcao(item))
        : itens.filter((item) => (filtroDaAba ? filtroDaAba(item) : true));

    return {
      totalItens: itens.length,
      valorTotalEmFluxo,
      contagemPorStatus,
      itens: itensFiltrados,
    };
  }

  private async resolverFornecedor(
    oficinaId: string,
    dto: { fornecedorId?: string; fornecedorNome?: string },
  ) {
    if (dto.fornecedorId) {
      const fornecedor = await this.prisma.fornecedor.findFirst({
        where: { id: dto.fornecedorId, oficinaId },
      });
      if (!fornecedor) {
        throw new BadRequestException('Fornecedor não encontrado');
      }
      return fornecedor;
    }
    if (dto.fornecedorNome) {
      return this.prisma.fornecedor.upsert({
        where: { oficinaId_nome: { oficinaId, nome: dto.fornecedorNome } },
        update: {},
        create: { oficinaId, nome: dto.fornecedorNome },
      });
    }
    throw new BadRequestException('Informe fornecedorId ou fornecedorNome');
  }

  private async garantirOsPecaDaOficina(osPecaId: string, oficinaId: string) {
    const osPeca = await this.prisma.oSPeca.findFirst({
      where: { id: osPecaId, ordemServico: { oficinaId } },
      include: { peca: { select: { nome: true } } },
    });
    if (!osPeca) {
      throw new NotFoundException('Peça não encontrada');
    }
    return osPeca;
  }
}
