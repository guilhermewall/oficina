import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OSMensagemTipo } from '@prisma/client';
import { MediaStorageService } from '../ordens-servico/media/media-storage.service';
import { PrismaService } from '../prisma/prisma.service';

const FOTO_MAX_BYTES = 15 * 1024 * 1024;
const FOTO_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

@Injectable()
export class OsMensagensService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mediaStorageService: MediaStorageService,
  ) {}

  async listar(ordemServicoId: string, oficinaId: string) {
    await this.garantirExiste(ordemServicoId, oficinaId);

    const mensagens = await this.prisma.oSMensagem.findMany({
      where: { ordemServicoId },
      include: { autor: { select: { nome: true } } },
      orderBy: { createdAt: 'asc' },
    });

    return mensagens.map((m) => this.toResumo(m));
  }

  async enviarTexto(
    ordemServicoId: string,
    oficinaId: string,
    autorId: string,
    conteudo: string,
  ) {
    await this.garantirExiste(ordemServicoId, oficinaId);

    const mensagem = await this.prisma.oSMensagem.create({
      data: { ordemServicoId, autorId, tipo: OSMensagemTipo.TEXTO, conteudo },
      include: { autor: { select: { nome: true } } },
    });
    return this.toResumo(mensagem);
  }

  async enviarFoto(
    ordemServicoId: string,
    oficinaId: string,
    autorId: string,
    file: Express.Multer.File,
  ) {
    await this.garantirExiste(ordemServicoId, oficinaId);

    if (!file) {
      throw new BadRequestException('Arquivo obrigatório');
    }
    if (!FOTO_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        `Tipo de arquivo não suportado: ${file.mimetype}`,
      );
    }
    if (file.size > FOTO_MAX_BYTES) {
      throw new BadRequestException('Arquivo excede o tamanho máximo de 15MB');
    }

    const { url } = await this.mediaStorageService.salvar({
      oficinaId,
      ordemServicoId,
      tipoOuSlot: 'chat',
      mimeType: file.mimetype,
      buffer: file.buffer,
    });

    const mensagem = await this.prisma.oSMensagem.create({
      data: {
        ordemServicoId,
        autorId,
        tipo: OSMensagemTipo.FOTO,
        url,
        mimeType: file.mimetype,
      },
      include: { autor: { select: { nome: true } } },
    });
    return this.toResumo(mensagem);
  }

  /** Até onde cada participante (menos quem está pedindo) já leu — base do "visto por" na UI. */
  async listarLeituras(
    ordemServicoId: string,
    oficinaId: string,
    usuarioId: string,
  ) {
    await this.garantirExiste(ordemServicoId, oficinaId);

    const leituras = await this.prisma.oSMensagemLeitura.findMany({
      where: { ordemServicoId, usuarioId: { not: usuarioId } },
      include: { usuario: { select: { nome: true } } },
    });

    return leituras.map((l) => ({
      usuarioId: l.usuarioId,
      usuarioNome: l.usuario.nome,
      lidaEm: l.lidaEm,
    }));
  }

  async contarNaoLidas(
    ordemServicoId: string,
    oficinaId: string,
    usuarioId: string,
  ): Promise<{ total: number }> {
    await this.garantirExiste(ordemServicoId, oficinaId);

    const leitura = await this.prisma.oSMensagemLeitura.findUnique({
      where: { ordemServicoId_usuarioId: { ordemServicoId, usuarioId } },
    });

    const total = await this.prisma.oSMensagem.count({
      where: {
        ordemServicoId,
        autorId: { not: usuarioId },
        createdAt: leitura ? { gt: leitura.lidaEm } : undefined,
      },
    });

    return { total };
  }

  async marcarComoLida(
    ordemServicoId: string,
    oficinaId: string,
    usuarioId: string,
  ): Promise<void> {
    await this.garantirExiste(ordemServicoId, oficinaId);

    await this.prisma.oSMensagemLeitura.upsert({
      where: { ordemServicoId_usuarioId: { ordemServicoId, usuarioId } },
      update: { lidaEm: new Date() },
      create: { ordemServicoId, usuarioId, lidaEm: new Date() },
    });
  }

  private toResumo(m: {
    id: string;
    autorId: string;
    autor: { nome: string };
    tipo: OSMensagemTipo;
    conteudo: string | null;
    url: string | null;
    mimeType: string | null;
    createdAt: Date;
  }) {
    return {
      id: m.id,
      autorId: m.autorId,
      autorNome: m.autor.nome,
      tipo: m.tipo,
      conteudo: m.conteudo,
      url: m.url,
      mimeType: m.mimeType,
      createdAt: m.createdAt,
    };
  }

  private async garantirExiste(ordemServicoId: string, oficinaId: string) {
    const os = await this.prisma.ordemServico.findFirst({
      where: { id: ordemServicoId, oficinaId },
      select: { id: true },
    });
    if (!os) {
      throw new NotFoundException('Ordem de serviço não encontrada');
    }
  }
}
