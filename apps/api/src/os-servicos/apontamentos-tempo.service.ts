import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApontamentoTempoTipo,
  OrdemServicoStatus,
  OSServicoStatus,
  Prisma,
} from '@prisma/client';
import { AuditoriaFinanceiraService } from '../auditoria-financeira/auditoria-financeira.service';
import { OrdensServicoService } from '../ordens-servico/ordens-servico.service';
import { PrismaService } from '../prisma/prisma.service';
import { PausarApontamentoDto } from './dto/pausar-apontamento.dto';

const CODIGO_UNIQUE_CONSTRAINT = 'P2002';

@Injectable()
export class ApontamentosTempoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ordensServicoService: OrdensServicoService,
    private readonly auditoriaFinanceiraService: AuditoriaFinanceiraService,
  ) {}

  async iniciar(osServicoId: string, oficinaId: string, usuarioId: string) {
    const servico = await this.buscarServicoAtribuido(
      osServicoId,
      oficinaId,
      usuarioId,
    );

    const [abertoNoServico, abertoDoUsuario, produtivosAnteriores] =
      await Promise.all([
        this.prisma.apontamentoTempo.findFirst({
          where: { osServicoId, finalizadoEm: null },
        }),
        this.prisma.apontamentoTempo.findFirst({
          where: {
            usuarioId,
            finalizadoEm: null,
            tipo: ApontamentoTempoTipo.PRODUTIVO,
          },
        }),
        this.prisma.apontamentoTempo.count({
          where: {
            osServico: { ordemServicoId: servico.ordemServicoId },
            tipo: ApontamentoTempoTipo.PRODUTIVO,
          },
        }),
      ]);
    if (abertoNoServico) {
      throw new ConflictException(
        'Já existe um apontamento em aberto para este serviço',
      );
    }
    if (abertoDoUsuario) {
      throw new ConflictException(
        'Você já tem um apontamento produtivo em aberto em outro serviço',
      );
    }

    try {
      await this.prisma.$transaction([
        this.prisma.apontamentoTempo.create({
          data: {
            osServicoId,
            usuarioId,
            tipo: ApontamentoTempoTipo.PRODUTIVO,
            iniciadoEm: new Date(),
          },
        }),
        this.prisma.oSServico.update({
          where: { id: osServicoId },
          data: { status: OSServicoStatus.EM_ANDAMENTO },
        }),
      ]);
    } catch (e) {
      throw this.tratarConflitoDeIntervaloAberto(e);
    }

    if (produtivosAnteriores === 0) {
      await this.ordensServicoService.mudarStatus(
        servico.ordemServicoId,
        oficinaId,
        OrdemServicoStatus.EM_EXECUCAO,
        usuarioId,
      );
    }
  }

  async pausar(
    osServicoId: string,
    oficinaId: string,
    usuarioId: string,
    dto: PausarApontamentoDto,
  ) {
    await this.buscarServicoAtribuido(osServicoId, oficinaId, usuarioId);

    const aberto = await this.prisma.apontamentoTempo.findFirst({
      where: {
        osServicoId,
        usuarioId,
        finalizadoEm: null,
        tipo: ApontamentoTempoTipo.PRODUTIVO,
      },
    });
    if (!aberto) {
      throw new BadRequestException(
        'Nenhum apontamento produtivo em aberto para pausar',
      );
    }

    const motivo = await this.prisma.motivoPausa.findFirst({
      where: { id: dto.motivoPausaId, oficinaId },
    });
    if (!motivo) {
      throw new BadRequestException('Motivo de pausa inválido');
    }

    await this.prisma.$transaction([
      this.prisma.apontamentoTempo.update({
        where: { id: aberto.id },
        data: { finalizadoEm: new Date() },
      }),
      this.prisma.apontamentoTempo.create({
        data: {
          osServicoId,
          usuarioId,
          tipo: ApontamentoTempoTipo.PARADO,
          motivoPausaId: dto.motivoPausaId,
          observacao: dto.observacao,
          iniciadoEm: new Date(),
        },
      }),
      this.prisma.oSServico.update({
        where: { id: osServicoId },
        data: { status: OSServicoStatus.PAUSADO },
      }),
    ]);
  }

  async retomar(osServicoId: string, oficinaId: string, usuarioId: string) {
    await this.buscarServicoAtribuido(osServicoId, oficinaId, usuarioId);

    const aberto = await this.prisma.apontamentoTempo.findFirst({
      where: {
        osServicoId,
        usuarioId,
        finalizadoEm: null,
        tipo: ApontamentoTempoTipo.PARADO,
      },
    });
    if (!aberto) {
      throw new BadRequestException('Nenhuma pausa em aberto para retomar');
    }

    try {
      await this.prisma.$transaction([
        this.prisma.apontamentoTempo.update({
          where: { id: aberto.id },
          data: { finalizadoEm: new Date() },
        }),
        this.prisma.apontamentoTempo.create({
          data: {
            osServicoId,
            usuarioId,
            tipo: ApontamentoTempoTipo.PRODUTIVO,
            iniciadoEm: new Date(),
          },
        }),
        this.prisma.oSServico.update({
          where: { id: osServicoId },
          data: { status: OSServicoStatus.EM_ANDAMENTO },
        }),
      ]);
    } catch (e) {
      throw this.tratarConflitoDeIntervaloAberto(e);
    }
  }

  async finalizar(osServicoId: string, oficinaId: string, usuarioId: string) {
    const servico = await this.buscarServicoAtribuido(
      osServicoId,
      oficinaId,
      usuarioId,
    );

    const aberto = await this.prisma.apontamentoTempo.findFirst({
      where: { osServicoId, finalizadoEm: null },
    });

    await this.prisma.$transaction([
      ...(aberto
        ? [
            this.prisma.apontamentoTempo.update({
              where: { id: aberto.id },
              data: { finalizadoEm: new Date() },
            }),
          ]
        : []),
      this.prisma.oSServico.update({
        where: { id: osServicoId },
        data: { status: OSServicoStatus.CONCLUIDO },
      }),
    ]);

    await this.avaliarDesvioHoras(
      osServicoId,
      servico.ordemServicoId,
      oficinaId,
    );

    const pendentes = await this.prisma.oSServico.count({
      where: {
        ordemServicoId: servico.ordemServicoId,
        status: { not: OSServicoStatus.CONCLUIDO },
      },
    });
    if (pendentes === 0) {
      await this.ordensServicoService.mudarStatus(
        servico.ordemServicoId,
        oficinaId,
        OrdemServicoStatus.EM_TESTE,
        usuarioId,
      );
    }
  }

  /** Soma o tempo produtivo real (já commitado) e compara com o previsto — Fase 5, auditoria financeira. */
  private async avaliarDesvioHoras(
    osServicoId: string,
    ordemServicoId: string,
    oficinaId: string,
  ) {
    const [osServico, produtivos] = await Promise.all([
      this.prisma.oSServico.findUnique({
        where: { id: osServicoId },
        select: { descricao: true, tempoPrevistoMinutos: true },
      }),
      this.prisma.apontamentoTempo.findMany({
        where: {
          osServicoId,
          tipo: ApontamentoTempoTipo.PRODUTIVO,
          finalizadoEm: { not: null },
        },
        select: { iniciadoEm: true, finalizadoEm: true },
      }),
    ]);
    if (!osServico) return;

    const tempoRealMinutos = produtivos.reduce(
      (soma, a) =>
        soma + (a.finalizadoEm!.getTime() - a.iniciadoEm.getTime()) / 60_000,
      0,
    );
    await this.auditoriaFinanceiraService.avaliarDesvioHoras(
      oficinaId,
      ordemServicoId,
      osServico.descricao,
      osServico.tempoPrevistoMinutos,
      tempoRealMinutos,
    );
  }

  /** Confirma que o serviço existe nesta oficina e está atribuído (ativamente) a este usuário. */
  private async buscarServicoAtribuido(
    osServicoId: string,
    oficinaId: string,
    usuarioId: string,
  ) {
    const servico = await this.prisma.oSServico.findFirst({
      where: {
        id: osServicoId,
        ordemServico: { oficinaId },
        atribuicoes: { some: { usuarioId, removidoEm: null } },
      },
      select: { id: true, ordemServicoId: true },
    });
    if (!servico) {
      throw new NotFoundException(
        'Serviço não encontrado ou não atribuído a você',
      );
    }
    return servico;
  }

  /** Rede de segurança contra corrida: os índices únicos parciais do banco viram um 409 amigável. */
  private tratarConflitoDeIntervaloAberto(e: unknown) {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === CODIGO_UNIQUE_CONSTRAINT
    ) {
      return new ConflictException(
        'Já existe um apontamento em aberto — atualize e tente novamente',
      );
    }
    return e;
  }
}
