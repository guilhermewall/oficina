import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CriarCustoFuncionarioDto } from './dto/criar-custo-funcionario.dto';

type CustoFuncionarioRow = Prisma.CustoFuncionarioGetPayload<Record<string, never>>;

@Injectable()
export class FuncionariosService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Só Financeiro/Proprietário chegam aqui (RBAC no controller) — é o único
   * lugar do sistema onde salário/custo-hora bruto aparecem numa resposta de API.
   * O Kanban/margem nunca devolvem esses campos, só a margem % já calculada.
   */
  async listarCustos(oficinaId: string) {
    const usuarios = await this.prisma.usuario.findMany({
      where: { oficinaId, ativo: true },
      include: { custosFuncionario: { where: { vigenciaFim: null } } },
      orderBy: { nome: 'asc' },
    });

    return usuarios.map((usuario) => ({
      usuarioId: usuario.id,
      usuarioNome: usuario.nome,
      role: usuario.role,
      custoVigente: usuario.custosFuncionario[0] ? this.toResumo(usuario.custosFuncionario[0]) : null,
    }));
  }

  async criarCusto(usuarioId: string, oficinaId: string, criadoPorId: string, dto: CriarCustoFuncionarioDto) {
    const usuario = await this.prisma.usuario.findFirst({ where: { id: usuarioId, oficinaId } });
    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado');
    }

    const vigenciaInicio = dto.vigenciaInicio ? new Date(dto.vigenciaInicio) : new Date();

    const criado = await this.prisma.$transaction(async (tx) => {
      // Nunca dá UPDATE num custo vigente — fecha o atual e cria um novo,
      // preservando o custo histórico correto de serviços já feitos.
      await tx.custoFuncionario.updateMany({
        where: { usuarioId, vigenciaFim: null },
        data: { vigenciaFim: vigenciaInicio },
      });

      return tx.custoFuncionario.create({
        data: {
          usuarioId,
          salarioBase: dto.salarioBase,
          encargosPct: dto.encargosPct,
          provisaoFeriasPct: dto.provisaoFeriasPct,
          provisaoDecimoPct: dto.provisaoDecimoPct,
          beneficiosMensais: dto.beneficiosMensais,
          outrosCustosMensais: dto.outrosCustosMensais ?? 0,
          horasProdutivasMes: dto.horasProdutivasMes,
          vigenciaInicio,
          criadoPorId,
        },
      });
    });

    return this.toResumo(criado);
  }

  private toResumo(c: CustoFuncionarioRow) {
    const custoMensalTotal =
      Number(c.salarioBase) *
        (1 + Number(c.encargosPct) / 100 + Number(c.provisaoFeriasPct) / 100 + Number(c.provisaoDecimoPct) / 100) +
      Number(c.beneficiosMensais) +
      Number(c.outrosCustosMensais);
    const custoHoraProdutiva = custoMensalTotal / Number(c.horasProdutivasMes);

    return {
      id: c.id,
      salarioBase: Number(c.salarioBase),
      encargosPct: Number(c.encargosPct),
      provisaoFeriasPct: Number(c.provisaoFeriasPct),
      provisaoDecimoPct: Number(c.provisaoDecimoPct),
      beneficiosMensais: Number(c.beneficiosMensais),
      outrosCustosMensais: Number(c.outrosCustosMensais),
      horasProdutivasMes: Number(c.horasProdutivasMes),
      vigenciaInicio: c.vigenciaInicio,
      vigenciaFim: c.vigenciaFim,
      custoMensalTotal,
      custoHoraProdutiva,
    };
  }
}
