import { Module } from '@nestjs/common';
import { AuditoriaFinanceiraModule } from '../auditoria-financeira/auditoria-financeira.module';
import { OrdensServicoModule } from '../ordens-servico/ordens-servico.module';
import { OsPecasModule } from '../os-pecas/os-pecas.module';
import { PainelController } from './painel.controller';
import { PainelService } from './painel.service';

@Module({
  imports: [OrdensServicoModule, OsPecasModule, AuditoriaFinanceiraModule],
  controllers: [PainelController],
  providers: [PainelService],
})
export class PainelModule {}
