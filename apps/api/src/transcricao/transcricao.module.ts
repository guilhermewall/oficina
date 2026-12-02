import { Module } from '@nestjs/common';
import { OficinasModule } from '../oficinas/oficinas.module';
import { TranscricaoController } from './transcricao.controller';
import { TranscricaoService } from './transcricao.service';

@Module({
  imports: [OficinasModule],
  controllers: [TranscricaoController],
  providers: [TranscricaoService],
  exports: [TranscricaoService],
})
export class TranscricaoModule {}
