import { Module } from '@nestjs/common';
import { AuditoriaFinanceiraModule } from '../auditoria-financeira/auditoria-financeira.module';
import { OrdensServicoModule } from '../ordens-servico/ordens-servico.module';
import { ApontamentosTempoService } from './apontamentos-tempo.service';
import { OsServicosController } from './os-servicos.controller';
import { OsServicosService } from './os-servicos.service';

@Module({
  imports: [OrdensServicoModule, AuditoriaFinanceiraModule],
  controllers: [OsServicosController],
  providers: [OsServicosService, ApontamentosTempoService],
})
export class OsServicosModule {}
