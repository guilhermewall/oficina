import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PecasService {
  constructor(private readonly prisma: PrismaService) {}

  listarPecas(oficinaId: string) {
    return this.prisma.peca.findMany({ where: { oficinaId }, orderBy: { nome: 'asc' } });
  }

  listarFornecedores(oficinaId: string) {
    return this.prisma.fornecedor.findMany({ where: { oficinaId }, orderBy: { nome: 'asc' } });
  }
}
