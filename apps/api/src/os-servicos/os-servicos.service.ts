import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AtribuirOSServicoDto } from './dto/atribuir-os-servico.dto';

@Injectable()
export class OsServicosService {
  constructor(private readonly prisma: PrismaService) {}

  async atribuir(
    osServicoId: string,
    oficinaId: string,
    atribuidoPorId: string,
    dto: AtribuirOSServicoDto,
  ) {
    await this.garantirOsServicoDaOficina(osServicoId, oficinaId);

    const mecanico = await this.prisma.usuario.findFirst({
      where: { id: dto.usuarioId, oficinaId, role: Role.MECANICO, ativo: true },
    });
    if (!mecanico) {
      throw new BadRequestException(
        'Usuário informado não é um mecânico ativo desta oficina',
      );
    }

    const atribuicao = await this.prisma.oSServicoAtribuicao.create({
      data: {
        osServicoId,
        usuarioId: dto.usuarioId,
        atribuidoPorId,
        prioridade: dto.prioridade,
        prazo: dto.prazo ? new Date(dto.prazo) : undefined,
      },
      include: { usuario: true },
    });

    return {
      id: atribuicao.id,
      usuarioId: atribuicao.usuarioId,
      usuarioNome: atribuicao.usuario.nome,
      prioridade: atribuicao.prioridade,
      prazo: atribuicao.prazo,
    };
  }

  async removerAtribuicao(
    osServicoId: string,
    oficinaId: string,
    atribuicaoId: string,
  ) {
    await this.garantirOsServicoDaOficina(osServicoId, oficinaId);
    return this.prisma.oSServicoAtribuicao.update({
      where: { id: atribuicaoId },
      data: { removidoEm: new Date() },
    });
  }

  /** Tela do Mecânico: serviços atribuídos a ele, com contexto da OS e apontamento aberto (se houver). */
  async listarAtribuidosAoUsuario(usuarioId: string, oficinaId: string) {
    const servicos = await this.prisma.oSServico.findMany({
      where: {
        ordemServico: { oficinaId },
        atribuicoes: { some: { usuarioId, removidoEm: null } },
      },
      include: {
        atribuicoes: {
          where: { removidoEm: null },
          include: { usuario: true },
        },
        ordemServico: { include: { veiculo: true, cliente: true } },
        apontamentos: {
          where: { finalizadoEm: null },
          include: { motivoPausa: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return servicos.map((servico) => {
      const aberto = servico.apontamentos[0] ?? null;
      return {
        id: servico.id,
        ordemServicoId: servico.ordemServicoId,
        descricao: servico.descricao,
        tempoPrevistoMinutos: servico.tempoPrevistoMinutos,
        valorCobrado: Number(servico.valorCobrado),
        status: servico.status,
        atribuicoes: servico.atribuicoes.map((a) => ({
          id: a.id,
          usuarioId: a.usuarioId,
          usuarioNome: a.usuario.nome,
          prioridade: a.prioridade,
          prazo: a.prazo,
        })),
        ordemServico: {
          id: servico.ordemServico.id,
          numero: servico.ordemServico.numero,
          veiculo: {
            id: servico.ordemServico.veiculo.id,
            placa: servico.ordemServico.veiculo.placa,
            marca: servico.ordemServico.veiculo.marca,
            modelo: servico.ordemServico.veiculo.modelo,
            ano: servico.ordemServico.veiculo.ano,
            motorizacao: servico.ordemServico.veiculo.motorizacao,
            combustivel: servico.ordemServico.veiculo.combustivel,
          },
          cliente: {
            id: servico.ordemServico.cliente.id,
            nome: servico.ordemServico.cliente.nome,
            telefone: servico.ordemServico.cliente.telefone,
          },
        },
        apontamentoAberto: aberto
          ? {
              tipo: aberto.tipo,
              iniciadoEm: aberto.iniciadoEm,
              motivoPausaNome: aberto.motivoPausa?.nome ?? null,
            }
          : null,
      };
    });
  }

  async garantirOsServicoDaOficina(osServicoId: string, oficinaId: string) {
    const servico = await this.prisma.oSServico.findFirst({
      where: { id: osServicoId, ordemServico: { oficinaId } },
      select: { id: true },
    });
    if (!servico) {
      throw new NotFoundException('Serviço de OS não encontrado');
    }
  }
}
