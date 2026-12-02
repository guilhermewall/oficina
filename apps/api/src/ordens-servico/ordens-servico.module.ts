import { Module } from '@nestjs/common';
import { AlertasModule } from '../alertas/alertas.module';
import { AuditoriaFinanceiraModule } from '../auditoria-financeira/auditoria-financeira.module';
import { ClientesModule } from '../clientes/clientes.module';
import { VeiculosModule } from '../veiculos/veiculos.module';
import { MediaStorageService } from './media/media-storage.service';
import { OrdensServicoController } from './ordens-servico.controller';
import { OrdensServicoService } from './ordens-servico.service';

@Module({
  imports: [
    ClientesModule,
    VeiculosModule,
    AlertasModule,
    AuditoriaFinanceiraModule,
  ],
  controllers: [OrdensServicoController],
  providers: [OrdensServicoService, MediaStorageService],
  exports: [OrdensServicoService],
})
export class OrdensServicoModule {}
