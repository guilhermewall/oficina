import { Controller, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/types';
import { TranscricaoService } from './transcricao.service';

const UPLOAD_LIMITE_BYTES = 25 * 1024 * 1024;

@Controller('transcricao')
@UseGuards(JwtAuthGuard)
export class TranscricaoController {
  constructor(private readonly transcricaoService: TranscricaoService) {}

  /** Sem @Roles: ditar a reclamação faz parte da entrada de veículo, aberta a qualquer papel logado. */
  @Post('audio')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: UPLOAD_LIMITE_BYTES } }))
  transcreverAudio(@UploadedFile() file: Express.Multer.File, @CurrentUser() user: AuthenticatedUser) {
    return this.transcricaoService.transcrever(file, user.oficinaId);
  }
}
