import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/types';
import { EnviarMensagemDto } from './dto/enviar-mensagem.dto';
import { OsMensagensService } from './os-mensagens.service';

const UPLOAD_LIMITE_BYTES = 15 * 1024 * 1024;

@Controller('ordens-servico/:id/mensagens')
@UseGuards(JwtAuthGuard)
export class OsMensagensController {
  constructor(private readonly osMensagensService: OsMensagensService) {}

  @Get()
  listar(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.osMensagensService.listar(id, user.oficinaId);
  }

  @Get('leituras')
  listarLeituras(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.osMensagensService.listarLeituras(id, user.oficinaId, user.id);
  }

  @Get('nao-lidas')
  contarNaoLidas(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.osMensagensService.contarNaoLidas(id, user.oficinaId, user.id);
  }

  @Patch('lida')
  marcarComoLida(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.osMensagensService.marcarComoLida(id, user.oficinaId, user.id);
  }

  @Post()
  enviarTexto(
    @Param('id') id: string,
    @Body() dto: EnviarMensagemDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.osMensagensService.enviarTexto(
      id,
      user.oficinaId,
      user.id,
      dto.conteudo,
    );
  }

  @Post('foto')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: UPLOAD_LIMITE_BYTES },
    }),
  )
  enviarFoto(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.osMensagensService.enviarFoto(
      id,
      user.oficinaId,
      user.id,
      file,
    );
  }
}
