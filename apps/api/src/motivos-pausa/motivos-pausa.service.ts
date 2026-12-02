import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MotivosPausaService {
  constructor(private readonly prisma: PrismaService) {}

  listar(oficinaId: string) {
    return this.prisma.motivoPausa.findMany({ where: { oficinaId, ativo: true }, orderBy: { nome: 'asc' } });
  }
}
