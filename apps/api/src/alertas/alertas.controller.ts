import { Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { AuthenticatedUser } from '../auth/types';
import { AlertasService } from './alertas.service';

@Controller('alertas')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.GESTOR, Role.PROPRIETARIO)
export class AlertasController {
  constructor(private readonly alertasService: AlertasService) {}

  @Get()
  listarNaoLidas(@CurrentUser() user: AuthenticatedUser) {
    return this.alertasService.listarNaoLidas(user.oficinaId);
  }

  @Get('contagem')
  contarNaoLidas(@CurrentUser() user: AuthenticatedUser) {
    return this.alertasService.contarNaoLidas(user.oficinaId);
  }

  @Patch(':id/lida')
  marcarLida(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.alertasService.marcarLida(id, user.oficinaId);
  }
}
