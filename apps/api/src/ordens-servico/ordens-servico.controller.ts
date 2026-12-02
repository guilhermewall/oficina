import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { OrdemServicoStatus, Role } from '@prisma/client';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { AuthenticatedUser } from '../auth/types';
import { AlterarStatusDto } from './dto/alterar-status.dto';
import { AtualizarOrdemServicoDto } from './dto/atualizar-ordem-servico.dto';
import { CriarAvariaDto } from './dto/criar-avaria.dto';
import { CriarOrdemServicoDto } from './dto/criar-ordem-servico.dto';
import { CriarOSServicoDto } from './dto/criar-os-servico.dto';
import { DefinirDiagnosticoDto } from './dto/definir-diagnostico.dto';
import { UploadMidiaDto } from './dto/upload-midia.dto';
import { OrdensServicoService } from './ordens-servico.service';

const UPLOAD_LIMITE_BYTES = 200 * 1024 * 1024;

@Controller('ordens-servico')
@UseGuards(JwtAuthGuard)
export class OrdensServicoController {
  constructor(private readonly ordensServicoService: OrdensServicoService) {}

  @Get('rascunho-aberto')
  rascunhoAberto(@CurrentUser() user: AuthenticatedUser) {
    return this.ordensServicoService.rascunhoAberto(user.oficinaId, user.id);
  }

  @Get('diagnosticos-atribuidos')
  @UseGuards(RolesGuard)
  @Roles(Role.MECANICO)
  listarDiagnosticosAtribuidos(@CurrentUser() user: AuthenticatedUser) {
    return this.ordensServicoService.listarDiagnosticosAtribuidos(
      user.oficinaId,
      user.id,
    );
  }

  @Get()
  listar(
    @Query('status')
    status: OrdemServicoStatus | OrdemServicoStatus[] | undefined,
    @Query('agrupado') agrupado: string | undefined,
    @Query('incluirRascunhos') incluirRascunhos: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const statuses = status
      ? Array.isArray(status)
        ? status
        : [status]
      : undefined;
    return this.ordensServicoService.listarKanban(
      user.oficinaId,
      statuses,
      incluirRascunhos === 'true',
    );
  }

  @Post()
  criar(
    @Body() dto: CriarOrdemServicoDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordensServicoService.criar(user.oficinaId, user.id, dto);
  }

  @Get(':id')
  buscarDetalhe(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordensServicoService.buscarDetalhe(id, user.oficinaId);
  }

  @Patch(':id')
  atualizar(
    @Param('id') id: string,
    @Body() dto: AtualizarOrdemServicoDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordensServicoService.atualizar(id, user.oficinaId, dto);
  }

  @Post(':id/avarias')
  adicionarAvaria(
    @Param('id') id: string,
    @Body() dto: CriarAvariaDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordensServicoService.adicionarAvaria(id, user.oficinaId, dto);
  }

  @Patch(':id/avarias/:avariaId')
  marcarAvaria(
    @Param('id') id: string,
    @Param('avariaId') avariaId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordensServicoService.marcarAvaria(
      id,
      user.oficinaId,
      avariaId,
      user.id,
    );
  }

  @Post(':id/midias')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: UPLOAD_LIMITE_BYTES },
    }),
  )
  uploadMidia(
    @Param('id') id: string,
    @Body() dto: UploadMidiaDto,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordensServicoService.uploadMidia(
      id,
      user.oficinaId,
      user.id,
      dto.tipo,
      dto.slot,
      dto.osAvariaId,
      dto.duracaoSegundos,
      file,
    );
  }

  @Delete(':id/midias/:midiaId')
  removerMidia(
    @Param('id') id: string,
    @Param('midiaId') midiaId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordensServicoService.removerMidia(id, user.oficinaId, midiaId);
  }

  @Patch(':id/confirmar')
  confirmar(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.ordensServicoService.confirmar(id, user.oficinaId);
  }

  @Post(':id/servicos')
  @UseGuards(RolesGuard)
  @Roles(Role.GESTOR, Role.PROPRIETARIO)
  criarServico(
    @Param('id') id: string,
    @Body() dto: CriarOSServicoDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordensServicoService.criarServico(
      id,
      user.oficinaId,
      user.id,
      dto,
    );
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(Role.GESTOR, Role.PROPRIETARIO)
  alterarStatus(
    @Param('id') id: string,
    @Body() dto: AlterarStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordensServicoService.alterarStatus(
      id,
      user.oficinaId,
      dto.status,
      user.id,
      dto.observacao,
    );
  }

  @Put(':id/diagnostico')
  @UseGuards(RolesGuard)
  @Roles(Role.GESTOR, Role.PROPRIETARIO, Role.MECANICO)
  definirDiagnostico(
    @Param('id') id: string,
    @Body() dto: DefinirDiagnosticoDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordensServicoService.definirDiagnostico(
      id,
      user.oficinaId,
      { id: user.id, role: user.role },
      dto,
    );
  }

  @Get(':id/auditoria')
  @UseGuards(RolesGuard)
  @Roles(Role.GESTOR, Role.PROPRIETARIO)
  listarAuditoria(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordensServicoService.listarAuditoria(id, user.oficinaId);
  }
}
