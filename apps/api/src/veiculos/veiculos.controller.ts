import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/types';
import { VeiculosService } from './veiculos.service';

@Controller('veiculos')
@UseGuards(JwtAuthGuard)
export class VeiculosController {
  constructor(private readonly veiculosService: VeiculosService) {}

  @Get('lookup')
  lookup(@Query('placa') placa: string, @CurrentUser() user: AuthenticatedUser) {
    return this.veiculosService.lookupPorPlaca(user.oficinaId, placa ?? '');
  }
}
