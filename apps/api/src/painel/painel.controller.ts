import { BadRequestException, Controller, Get, Query, UseGuards } from '@nestjs/common';
import { PERIODOS_PAINEL, type PeriodoPainel } from '@oficina/shared';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { AuthenticatedUser } from '../auth/types';
import { PainelService } from './painel.service';

@Controller('painel')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.GESTOR, Role.PROPRIETARIO)
export class PainelController {
  constructor(private readonly painelService: PainelService) {}

  @Get()
  buscarResumo(
    @Query('periodo') periodo: string | undefined,
    @Query('inicio') inicio: string | undefined,
    @Query('fim') fim: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const periodoValido = this.validarPeriodo(periodo);
    return this.painelService.buscarResumo(user.oficinaId, periodoValido, inicio, fim);
  }

  @Get('patio')
  buscarPatioDetalhe(@CurrentUser() user: AuthenticatedUser) {
    return this.painelService.buscarPatioDetalhe(user.oficinaId);
  }

  @Get('financeiro')
  buscarFinanceiroResumo(
    @Query('periodo') periodo: string | undefined,
    @Query('inicio') inicio: string | undefined,
    @Query('fim') fim: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const periodoValido = this.validarPeriodo(periodo);
    return this.painelService.buscarFinanceiroResumo(user.oficinaId, periodoValido, inicio, fim);
  }

  @Get('produtividade')
  buscarProdutividadeResumo(
    @Query('periodo') periodo: string | undefined,
    @Query('inicio') inicio: string | undefined,
    @Query('fim') fim: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const periodoValido = this.validarPeriodo(periodo);
    return this.painelService.buscarProdutividadeResumo(user.oficinaId, periodoValido, inicio, fim);
  }

  private validarPeriodo(periodo: string | undefined): PeriodoPainel {
    if (periodo && !(PERIODOS_PAINEL as readonly string[]).includes(periodo)) {
      throw new BadRequestException(`periodo deve ser um de: ${PERIODOS_PAINEL.join(', ')}`);
    }
    return (PERIODOS_PAINEL as readonly string[]).includes(periodo ?? '') ? (periodo as PeriodoPainel) : 'mes';
  }
}
