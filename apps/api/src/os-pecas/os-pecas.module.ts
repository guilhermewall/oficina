import { Module } from '@nestjs/common';
import { AuditoriaFinanceiraModule } from '../auditoria-financeira/auditoria-financeira.module';
import { OsPecasController } from './os-pecas.controller';
import { OsPecasService } from './os-pecas.service';

@Module({
  imports: [AuditoriaFinanceiraModule],
  controllers: [OsPecasController],
  providers: [OsPecasService],
  exports: [OsPecasService],
})
export class OsPecasModule {}
