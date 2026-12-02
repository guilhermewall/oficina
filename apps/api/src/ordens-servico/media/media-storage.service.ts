import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const EXTENSAO_POR_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'audio/mp4': 'm4a',
  'audio/m4a': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/mpeg': 'mp3',
};

interface SalvarMidiaInput {
  oficinaId: string;
  ordemServicoId: string;
  tipoOuSlot: string;
  mimeType: string;
  buffer: Buffer;
}

@Injectable()
export class MediaStorageService {
  constructor(private readonly configService: ConfigService) {}

  private get uploadsRoot(): string {
    return join(process.cwd(), this.configService.get<string>('UPLOADS_DIR', 'uploads'));
  }

  async salvar(input: SalvarMidiaInput): Promise<{ url: string; tamanhoBytes: number }> {
    const extensao = EXTENSAO_POR_MIME[input.mimeType] ?? 'bin';
    const nomeArquivo = `${randomUUID()}-${input.tipoOuSlot.toLowerCase()}.${extensao}`;
    const diretorio = join(this.uploadsRoot, input.oficinaId, input.ordemServicoId);

    await mkdir(diretorio, { recursive: true });
    await writeFile(join(diretorio, nomeArquivo), input.buffer);

    return {
      url: `/uploads/${input.oficinaId}/${input.ordemServicoId}/${nomeArquivo}`,
      tamanhoBytes: input.buffer.length,
    };
  }

  /** Usado ao regravar vídeo/áudio/assinatura (substitui o arquivo anterior). */
  async remover(url: string): Promise<void> {
    const caminhoRelativo = url.replace(/^\/uploads\//, '');
    await unlink(join(this.uploadsRoot, caminhoRelativo)).catch(() => undefined);
  }
}
