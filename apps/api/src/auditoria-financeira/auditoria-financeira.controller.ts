import { Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { AuthenticatedUser } from '../auth/types';
import { AuditoriaFinanceiraService } from './auditoria-financeira.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class AuditoriaFinanceiraController {
  constructor(
    private readonly auditoriaFinanceiraService: AuditoriaFinanceiraService,
  ) {}

  @Get('auditoria-financeira')
  @UseGuards(RolesGuard)
  @Roles(Role.GESTOR, Role.PROPRIETARIO)
  listarPendentes(@CurrentUser() user: AuthenticatedUser) {
    return this.auditoriaFinanceiraService.listarPendentes(user.oficinaId);
  }

  @Get('auditoria-financeira/resolvidas')
  @UseGuards(RolesGuard)
  @Roles(Role.GESTOR, Role.PROPRIETARIO)
  listarResolvidas(@CurrentUser() user: AuthenticatedUser) {
    return this.auditoriaFinanceiraService.listarResolvidas(user.oficinaId);
  }

  @Get('ordens-servico/:id/auditoria-financeira')
  listarPorOS(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.auditoriaFinanceiraService.listarPorOS(id, user.oficinaId);
  }

  @Patch('auditoria-financeira/:id/resolver')
  @UseGuards(RolesGuard)
  @Roles(Role.GESTOR, Role.PROPRIETARIO)
  resolver(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.auditoriaFinanceiraService.resolver(
      id,
      user.oficinaId,
      user.id,
    );
  }
}
