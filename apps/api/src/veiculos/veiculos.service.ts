import { Injectable, NotFoundException } from '@nestjs/common';
import { normalizePlaca } from '@oficina/shared';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

interface UpsertVeiculoInput {
  oficinaId: string;
  clienteId: string;
  veiculoId?: string;
  placa: string;
  marca?: string;
  modelo?: string;
  ano?: number;
  motorizacao?: string;
  combustivel?: string;
}

@Injectable()
export class VeiculosService {
  constructor(private readonly prisma: PrismaService) {}

  async lookupPorPlaca(oficinaId: string, placaBruta: string) {
    const placa = normalizePlaca(placaBruta);

    const veiculo = await this.prisma.veiculo.findUnique({
      where: { oficinaId_placa: { oficinaId, placa } },
      include: { cliente: true },
    });

    if (!veiculo) {
      return { encontrado: false as const };
    }

    const totalOrdensServicoAnteriores = await this.prisma.ordemServico.count({
      where: { veiculoId: veiculo.id, confirmadaEm: { not: null } },
    });

    return {
      encontrado: true as const,
      veiculo: {
        id: veiculo.id,
        placa: veiculo.placa,
        marca: veiculo.marca,
        modelo: veiculo.modelo,
        ano: veiculo.ano,
        motorizacao: veiculo.motorizacao,
        combustivel: veiculo.combustivel,
      },
      cliente: { id: veiculo.cliente.id, nome: veiculo.cliente.nome, telefone: veiculo.cliente.telefone },
      totalOrdensServicoAnteriores,
      passagemAtual: totalOrdensServicoAnteriores + 1,
    };
  }

  async buscarPorId(id: string) {
    const veiculo = await this.prisma.veiculo.findUnique({ where: { id } });
    if (!veiculo) {
      throw new NotFoundException('Veículo não encontrado');
    }
    return veiculo;
  }

  /** Reaproveita pelo `veiculoId` ou pela placa; senão cria um novo. */
  async upsertParaOS(input: UpsertVeiculoInput, tx: Prisma.TransactionClient = this.prisma) {
    if (input.veiculoId) {
      return tx.veiculo.findUniqueOrThrow({ where: { id: input.veiculoId } });
    }

    const placa = normalizePlaca(input.placa);
    const existente = await tx.veiculo.findUnique({ where: { oficinaId_placa: { oficinaId: input.oficinaId, placa } } });
    if (existente) {
      return existente;
    }

    return tx.veiculo.create({
      data: {
        oficinaId: input.oficinaId,
        clienteId: input.clienteId,
        placa,
        marca: input.marca,
        modelo: input.modelo,
        ano: input.ano,
        motorizacao: input.motorizacao,
        combustivel: input.combustivel,
      },
    });
  }
}
