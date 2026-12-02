import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { AuthenticatedUser } from '../auth/types';
import { ApontamentosTempoService } from './apontamentos-tempo.service';
import { AtribuirOSServicoDto } from './dto/atribuir-os-servico.dto';
import { PausarApontamentoDto } from './dto/pausar-apontamento.dto';
import { OsServicosService } from './os-servicos.service';

@Controller('os-servicos')
@UseGuards(JwtAuthGuard)
export class OsServicosController {
  constructor(
    private readonly osServicosService: OsServicosService,
    private readonly apontamentosTempoService: ApontamentosTempoService,
  ) {}

  @Get()
  listar(
    @Query('atribuidoA') atribuidoA: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (atribuidoA !== 'me') {
      throw new BadRequestException('Use ?atribuidoA=me');
    }
    return this.osServicosService.listarAtribuidosAoUsuario(
      user.id,
      user.oficinaId,
    );
  }

  @Post(':id/atribuicoes')
  @UseGuards(RolesGuard)
  @Roles(Role.GESTOR, Role.PROPRIETARIO)
  atribuir(
    @Param('id') id: string,
    @Body() dto: AtribuirOSServicoDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.osServicosService.atribuir(id, user.oficinaId, user.id, dto);
  }

  @Delete(':id/atribuicoes/:atribuicaoId')
  @UseGuards(RolesGuard)
  @Roles(Role.GESTOR, Role.PROPRIETARIO)
  removerAtribuicao(
    @Param('id') id: string,
    @Param('atribuicaoId') atribuicaoId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.osServicosService.removerAtribuicao(
      id,
      user.oficinaId,
      atribuicaoId,
    );
  }

  @Post(':id/apontamentos/iniciar')
  @UseGuards(RolesGuard)
  @Roles(Role.MECANICO)
  iniciar(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.apontamentosTempoService.iniciar(id, user.oficinaId, user.id);
  }

  @Post(':id/apontamentos/pausar')
  @UseGuards(RolesGuard)
  @Roles(Role.MECANICO)
  pausar(
    @Param('id') id: string,
    @Body() dto: PausarApontamentoDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.apontamentosTempoService.pausar(
      id,
      user.oficinaId,
      user.id,
      dto,
    );
  }

  @Post(':id/apontamentos/retomar')
  @UseGuards(RolesGuard)
  @Roles(Role.MECANICO)
  retomar(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.apontamentosTempoService.retomar(id, user.oficinaId, user.id);
  }

  @Post(':id/apontamentos/finalizar')
  @UseGuards(RolesGuard)
  @Roles(Role.MECANICO)
  finalizar(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.apontamentosTempoService.finalizar(id, user.oficinaId, user.id);
  }
}
