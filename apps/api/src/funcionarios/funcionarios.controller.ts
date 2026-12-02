import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { AuthenticatedUser } from '../auth/types';
import { CriarCustoFuncionarioDto } from './dto/criar-custo-funcionario.dto';
import { FuncionariosService } from './funcionarios.service';

@Controller('funcionarios')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.FINANCEIRO, Role.PROPRIETARIO)
export class FuncionariosController {
  constructor(private readonly funcionariosService: FuncionariosService) {}

  @Get('custos')
  listarCustos(@CurrentUser() user: AuthenticatedUser) {
    return this.funcionariosService.listarCustos(user.oficinaId);
  }

  @Post(':usuarioId/custos')
  criarCusto(
    @Param('usuarioId') usuarioId: string,
    @Body() dto: CriarCustoFuncionarioDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.funcionariosService.criarCusto(usuarioId, user.oficinaId, user.id, dto);
  }
}
