import { Module } from '@nestjs/common';
import { MotivosPausaController } from './motivos-pausa.controller';
import { MotivosPausaService } from './motivos-pausa.service';

@Module({
  controllers: [MotivosPausaController],
  providers: [MotivosPausaService],
})
export class MotivosPausaModule {}
