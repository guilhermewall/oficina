import { Injectable, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AlertaTipo, OrdemServicoStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const LIMITE_HORAS_VEICULO_PARADO = 48;

@Injectable()
export class AlertasService {
  constructor(private readonly prisma: PrismaService) {}

  /** Idempotente: não duplica se já existe um alerta do mesmo tipo/OS ainda não lido. */
  async criar(
    oficinaId: string,
    tipo: AlertaTipo,
    ordemServicoId: string | null,
    mensagem: string,
  ) {
    const existente = await this.prisma.alerta.findFirst({
      where: { oficinaId, tipo, ordemServicoId, lidoEm: null },
    });
    if (existente) {
      return existente;
    }
    return this.prisma.alerta.create({
      data: { oficinaId, tipo, ordemServicoId, mensagem },
    });
  }

  async listarNaoLidas(oficinaId: string) {
    return this.prisma.alerta.findMany({
      where: { oficinaId, lidoEm: null },
      orderBy: { criadoEm: 'desc' },
    });
  }

  async contarNaoLidas(oficinaId: string): Promise<{ total: number }> {
    const total = await this.prisma.alerta.count({
      where: { oficinaId, lidoEm: null },
    });
    return { total };
  }

  async marcarLida(id: string, oficinaId: string) {
    const alerta = await this.prisma.alerta.findFirst({
      where: { id, oficinaId },
    });
    if (!alerta) {
      throw new NotFoundException('Alerta não encontrado');
    }
    return this.prisma.alerta.update({
      where: { id },
      data: { lidoEm: new Date() },
    });
  }

  /** Único tipo de alerta baseado em tempo decorrido — os demais (entrada/entrega) são disparados por evento. */
  @Cron(CronExpression.EVERY_30_MINUTES)
  async avaliarVeiculosParados() {
    const limite = new Date(
      Date.now() - LIMITE_HORAS_VEICULO_PARADO * 60 * 60 * 1000,
    );
    const parados = await this.prisma.ordemServico.findMany({
      where: {
        status: { not: OrdemServicoStatus.ENTREGUE },
        statusDesde: { lt: limite },
      },
      select: {
        id: true,
        oficinaId: true,
        numero: true,
        veiculo: { select: { placa: true } },
      },
    });

    for (const os of parados) {
      await this.criar(
        os.oficinaId,
        AlertaTipo.VEICULO_PARADO,
        os.id,
        `OS #${os.numero} (${os.veiculo.placa}) parada há mais de ${LIMITE_HORAS_VEICULO_PARADO}h sem avançar de status`,
      );
    }
  }
}
