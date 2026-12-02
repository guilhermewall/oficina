import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/types';
import { PecasService } from './pecas.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class PecasController {
  constructor(private readonly pecasService: PecasService) {}

  @Get('pecas')
  listarPecas(@CurrentUser() user: AuthenticatedUser) {
    return this.pecasService.listarPecas(user.oficinaId);
  }

  @Get('fornecedores')
  listarFornecedores(@CurrentUser() user: AuthenticatedUser) {
    return this.pecasService.listarFornecedores(user.oficinaId);
  }
}
