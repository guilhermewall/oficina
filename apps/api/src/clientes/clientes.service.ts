import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

interface UpsertClienteInput {
  oficinaId: string;
  id?: string;
  nome?: string;
  telefone?: string;
}

@Injectable()
export class ClientesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Reaproveita o cliente pelo id se informado; senão cria um novo.
   * Usado só pelo fluxo de criação de OS (sem tela de cadastro manual ainda).
   */
  async upsertParaOS(input: UpsertClienteInput, tx: Prisma.TransactionClient = this.prisma) {
    if (input.id) {
      return tx.cliente.findUniqueOrThrow({ where: { id: input.id } });
    }

    return tx.cliente.create({
      data: {
        oficinaId: input.oficinaId,
        nome: input.nome ?? 'Cliente não identificado',
        telefone: input.telefone,
      },
    });
  }
}
