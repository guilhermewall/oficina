import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { AuthenticatedUser } from '../auth/types';
import { AtualizarConfiguracaoDto } from './dto/atualizar-configuracao.dto';
import { OficinasService } from './oficinas.service';

@Controller('oficinas')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.GESTOR, Role.PROPRIETARIO)
export class OficinasController {
  constructor(private readonly oficinasService: OficinasService) {}

  /**
   * Quais recursos opcionais estão ligados nesta oficina. Aberto a qualquer papel
   * logado (sem @Roles) porque o app usa isso pra decidir o que mostrar na tela —
   * diferente de `configuracao`, que expõe margens e é restrito à gestão.
   */
  @Get('recursos')
  @Roles(...Object.values(Role))
  buscarRecursos(@CurrentUser() user: AuthenticatedUser) {
    return this.oficinasService.buscarRecursos(user.oficinaId);
  }

  @Get('configuracao')
  buscarConfiguracao(@CurrentUser() user: AuthenticatedUser) {
    return this.oficinasService.buscarConfiguracao(user.oficinaId);
  }

  @Patch('configuracao')
  atualizarConfiguracao(@Body() dto: AtualizarConfiguracaoDto, @CurrentUser() user: AuthenticatedUser) {
    return this.oficinasService.atualizarConfiguracao(user.oficinaId, dto);
  }
}
