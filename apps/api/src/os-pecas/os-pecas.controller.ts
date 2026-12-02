import {
  BadRequestException,
  Body,
  Controller,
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
import { AdicionarCotacaoDto } from './dto/adicionar-cotacao.dto';
import { AplicarPecaDto } from './dto/aplicar-peca.dto';
import { AprovarCompraDto } from './dto/aprovar-compra.dto';
import { SolicitarPecaDto } from './dto/solicitar-peca.dto';
import { OsPecasService } from './os-pecas.service';

const ABAS_VALIDAS = [
  'precisa_acao',
  'todas',
  'atrasadas',
  'solicitada',
  'cotada',
  'comprada',
  'recebida',
  'aplicada_nao_cobrada',
] as const;

@Controller()
@UseGuards(JwtAuthGuard)
export class OsPecasController {
  constructor(private readonly osPecasService: OsPecasService) {}

  @Get('pecas-compra')
  @UseGuards(RolesGuard)
  @Roles(Role.GESTOR, Role.PROPRIETARIO, Role.COMPRAS, Role.FINANCEIRO)
  listar(
    @Query('aba') aba: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const abaValida = (ABAS_VALIDAS as readonly string[]).includes(aba ?? '')
      ? (aba as (typeof ABAS_VALIDAS)[number])
      : 'todas';
    if (aba && !(ABAS_VALIDAS as readonly string[]).includes(aba)) {
      throw new BadRequestException(
        `aba deve ser uma de: ${ABAS_VALIDAS.join(', ')}`,
      );
    }
    return this.osPecasService.listar(user.oficinaId, abaValida);
  }

  @Post('ordens-servico/:id/pecas')
  @UseGuards(RolesGuard)
  @Roles(Role.MECANICO, Role.GESTOR, Role.PROPRIETARIO, Role.COMPRAS)
  solicitar(
    @Param('id') id: string,
    @Body() dto: SolicitarPecaDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.osPecasService.solicitar(id, user.oficinaId, user.id, dto);
  }

  @Post('os-pecas/:id/cotacoes')
  @UseGuards(RolesGuard)
  @Roles(Role.GESTOR, Role.PROPRIETARIO, Role.COMPRAS)
  adicionarCotacao(
    @Param('id') id: string,
    @Body() dto: AdicionarCotacaoDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.osPecasService.adicionarCotacao(id, user.oficinaId, dto);
  }

  @Post('os-pecas/:id/aprovar-compra')
  @UseGuards(RolesGuard)
  @Roles(Role.GESTOR, Role.PROPRIETARIO, Role.COMPRAS)
  aprovarCompra(
    @Param('id') id: string,
    @Body() dto: AprovarCompraDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.osPecasService.aprovarCompra(id, user.oficinaId, dto);
  }

  @Post('os-pecas/:id/receber')
  @UseGuards(RolesGuard)
  @Roles(Role.GESTOR, Role.PROPRIETARIO, Role.COMPRAS)
  receber(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.osPecasService.receber(id, user.oficinaId);
  }

  @Post('os-pecas/:id/aplicar')
  @UseGuards(RolesGuard)
  @Roles(Role.MECANICO, Role.GESTOR, Role.PROPRIETARIO)
  aplicar(
    @Param('id') id: string,
    @Body() dto: AplicarPecaDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.osPecasService.aplicar(id, user.oficinaId, user.id, dto);
  }

  @Post('os-pecas/:id/cobrar')
  @UseGuards(RolesGuard)
  @Roles(Role.GESTOR, Role.PROPRIETARIO, Role.FINANCEIRO)
  cobrar(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.osPecasService.cobrar(id, user.oficinaId);
  }
}
