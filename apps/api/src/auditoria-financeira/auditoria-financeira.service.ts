import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AuditoriaOcorrenciaStatus,
  AuditoriaRegraTipo,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditoriaFinanceiraService {
  constructor(private readonly prisma: PrismaService) {}

  async avaliarMargemPeca(
    oficinaId: string,
    ordemServicoId: string,
    descricaoPeca: string,
    custoUnitario: number,
    precoVendaUnitario: number,
    quantidade: number,
  ) {
    if (precoVendaUnitario <= 0) return;

    const margemMinimaPct = await this.buscarMargemMinimaPecasPct(oficinaId);
    const percentual =
      ((precoVendaUnitario - custoUnitario) / precoVendaUnitario) * 100;
    if (percentual >= margemMinimaPct) return;

    const impactoValor =
      (quantidade * precoVendaUnitario * (margemMinimaPct - percentual)) / 100;
    await this.criarOcorrencia({
      oficinaId,
      ordemServicoId,
      tipo: AuditoriaRegraTipo.PECA_MARGEM_ABAIXO_MINIMO,
      descricao: `Peça "${descricaoPeca}" vendida com margem de ${percentual.toFixed(1)}%, abaixo do mínimo de ${margemMinimaPct}%`,
      impactoValor,
    });
  }

  async avaliarMargemOS(
    oficinaId: string,
    ordemServicoId: string,
    percentual: number | null,
    margemMinimaPct: number,
    receitaTotal: number,
  ) {
    if (percentual === null || percentual >= margemMinimaPct) return;

    const impactoValor = (receitaTotal * (margemMinimaPct - percentual)) / 100;
    await this.criarOcorrencia({
      oficinaId,
      ordemServicoId,
      tipo: AuditoriaRegraTipo.OS_MARGEM_GERAL_ABAIXO_MINIMO,
      descricao: `OS fechada com margem de ${percentual.toFixed(1)}%, abaixo do mínimo de ${margemMinimaPct}%`,
      impactoValor,
    });
  }

  async avaliarDesvioHoras(
    oficinaId: string,
    ordemServicoId: string,
    descricaoServico: string,
    tempoPrevistoMinutos: number,
    tempoRealMinutos: number,
  ) {
    if (tempoPrevistoMinutos <= 0) return;

    const config = await this.prisma.oficinaConfiguracao.findUnique({
      where: { oficinaId },
    });
    const toleranciaPct = Number(config?.toleranciaDesvioHorasPct ?? 0);
    const desvioPct =
      ((tempoRealMinutos - tempoPrevistoMinutos) / tempoPrevistoMinutos) * 100;
    if (desvioPct <= toleranciaPct) return;

    await this.criarOcorrencia({
      oficinaId,
      ordemServicoId,
      tipo: AuditoriaRegraTipo.DESVIO_HORAS_ACIMA_TOLERANCIA,
      descricao: `Serviço "${descricaoServico}" levou ${desvioPct.toFixed(0)}% a mais que o previsto (tolerância: ${toleranciaPct}%)`,
      impactoValor: null,
    });
  }

  async listarPendentes(oficinaId: string) {
    const ocorrencias = await this.prisma.auditoriaOcorrencia.findMany({
      where: { oficinaId, status: AuditoriaOcorrenciaStatus.PENDENTE },
      include: {
        ordemServico: {
          select: { numero: true, veiculo: { select: { placa: true } } },
        },
      },
      orderBy: { criadoEm: 'desc' },
    });
    return ocorrencias.map((o) => this.toResumo(o));
  }

  async listarResolvidas(oficinaId: string) {
    const ocorrencias = await this.prisma.auditoriaOcorrencia.findMany({
      where: { oficinaId, status: AuditoriaOcorrenciaStatus.RESOLVIDA },
      include: {
        ordemServico: { select: { numero: true, veiculo: { select: { placa: true } } } },
        resolvidoPor: { select: { nome: true } },
      },
      orderBy: { resolvidoEm: 'desc' },
      take: 50,
    });
    return ocorrencias.map((o) => this.toResumo(o));
  }

  async listarPorOS(ordemServicoId: string, oficinaId: string) {
    const ocorrencias = await this.prisma.auditoriaOcorrencia.findMany({
      where: { ordemServicoId, ordemServico: { oficinaId } },
      include: {
        ordemServico: {
          select: { numero: true, veiculo: { select: { placa: true } } },
        },
      },
      orderBy: { criadoEm: 'desc' },
    });
    return ocorrencias.map((o) => this.toResumo(o));
  }

  async resolver(id: string, oficinaId: string, usuarioId: string) {
    const ocorrencia = await this.prisma.auditoriaOcorrencia.findFirst({
      where: { id, oficinaId },
    });
    if (!ocorrencia) {
      throw new NotFoundException('Ocorrência não encontrada');
    }
    return this.prisma.auditoriaOcorrencia.update({
      where: { id },
      data: {
        status: AuditoriaOcorrenciaStatus.RESOLVIDA,
        resolvidoPorId: usuarioId,
        resolvidoEm: new Date(),
      },
    });
  }

  private async buscarMargemMinimaPecasPct(oficinaId: string): Promise<number> {
    const config = await this.prisma.oficinaConfiguracao.findUnique({
      where: { oficinaId },
    });
    return Number(config?.margemMinimaPecasPct ?? 0);
  }

  private async criarOcorrencia(input: {
    oficinaId: string;
    ordemServicoId: string;
    tipo: AuditoriaRegraTipo;
    descricao: string;
    impactoValor: number | null;
  }) {
    return this.prisma.auditoriaOcorrencia.create({
      data: {
        oficinaId: input.oficinaId,
        ordemServicoId: input.ordemServicoId,
        tipo: input.tipo,
        descricao: input.descricao,
        impactoValor:
          input.impactoValor !== null
            ? new Prisma.Decimal(input.impactoValor)
            : null,
      },
    });
  }

  private toResumo(o: {
    id: string;
    tipo: AuditoriaRegraTipo;
    descricao: string;
    impactoValor: Prisma.Decimal | null;
    status: AuditoriaOcorrenciaStatus;
    ordemServicoId: string;
    ordemServico: { numero: number; veiculo: { placa: string } };
    criadoEm: Date;
    resolvidoEm?: Date | null;
    resolvidoPor?: { nome: string } | null;
  }) {
    return {
      id: o.id,
      tipo: o.tipo,
      descricao: o.descricao,
      impactoValor: o.impactoValor !== null ? Number(o.impactoValor) : null,
      status: o.status,
      ordemServicoId: o.ordemServicoId,
      ordemServicoNumero: o.ordemServico.numero,
      veiculoPlaca: o.ordemServico.veiculo.placa,
      criadoEm: o.criadoEm,
      resolvidoEm: o.resolvidoEm ?? undefined,
      resolvidoPorNome: o.resolvidoPor?.nome,
    };
  }
}
