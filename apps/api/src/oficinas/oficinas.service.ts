import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AtualizarConfiguracaoDto } from './dto/atualizar-configuracao.dto';

@Injectable()
export class OficinasService {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.oficina.findUnique({ where: { id } });
  }

  buscarConfiguracao(oficinaId: string) {
    return this.prisma.oficinaConfiguracao.findUniqueOrThrow({ where: { oficinaId } }).then(this.toResumo);
  }

  async atualizarConfiguracao(oficinaId: string, dto: AtualizarConfiguracaoDto) {
    const atualizada = await this.prisma.oficinaConfiguracao.update({ where: { oficinaId }, data: dto });
    return this.toResumo(atualizada);
  }

  /** Recursos opcionais ligados — o app consulta pra decidir o que oferecer na tela. */
  async buscarRecursos(oficinaId: string): Promise<{ iaAtivada: boolean }> {
    return { iaAtivada: await this.iaEstaAtivada(oficinaId) };
  }

  /** Usado pelos serviços de IA como porteiro — nunca envie dado externo sem passar por aqui. */
  async iaEstaAtivada(oficinaId: string): Promise<boolean> {
    const config = await this.prisma.oficinaConfiguracao.findUnique({
      where: { oficinaId },
      select: { iaAtivada: true },
    });
    return config?.iaAtivada ?? false;
  }

  private toResumo(config: {
    margemMinimaPecasPct: unknown;
    margemMinimaGeralPct: unknown;
    toleranciaDesvioHorasPct: unknown;
    custoOcupacaoDiariaEstimado: unknown;
    metaUtilizacaoHorasPct: unknown;
    iaAtivada: boolean;
  }) {
    return {
      margemMinimaPecasPct: Number(config.margemMinimaPecasPct),
      margemMinimaGeralPct: Number(config.margemMinimaGeralPct),
      toleranciaDesvioHorasPct: Number(config.toleranciaDesvioHorasPct),
      custoOcupacaoDiariaEstimado: Number(config.custoOcupacaoDiariaEstimado),
      metaUtilizacaoHorasPct: Number(config.metaUtilizacaoHorasPct),
      iaAtivada: config.iaAtivada,
    };
  }
}
