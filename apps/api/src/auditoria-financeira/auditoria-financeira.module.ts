import { Module } from '@nestjs/common';
import { AuditoriaFinanceiraController } from './auditoria-financeira.controller';
import { AuditoriaFinanceiraService } from './auditoria-financeira.service';

@Module({
  controllers: [AuditoriaFinanceiraController],
  providers: [AuditoriaFinanceiraService],
  exports: [AuditoriaFinanceiraService],
})
export class AuditoriaFinanceiraModule {}
