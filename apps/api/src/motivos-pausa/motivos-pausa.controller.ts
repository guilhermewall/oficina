import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/types';
import { MotivosPausaService } from './motivos-pausa.service';

@Controller('motivos-pausa')
@UseGuards(JwtAuthGuard)
export class MotivosPausaController {
  constructor(private readonly motivosPausaService: MotivosPausaService) {}

  @Get()
  listar(@CurrentUser() user: AuthenticatedUser) {
    return this.motivosPausaService.listar(user.oficinaId);
  }
}
