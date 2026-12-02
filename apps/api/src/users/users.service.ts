import { Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string) {
    return this.prisma.usuario.findUnique({ where: { email } });
  }

  findById(id: string) {
    return this.prisma.usuario.findUnique({ where: { id } });
  }

  async listarPorRole(oficinaId: string, role: Role) {
    const usuarios = await this.prisma.usuario.findMany({
      where: { oficinaId, role, ativo: true },
      select: { id: true, nome: true },
      orderBy: { nome: 'asc' },
    });
    return usuarios;
  }
}
