import { Module } from '@nestjs/common';
import { MediaStorageService } from '../ordens-servico/media/media-storage.service';
import { OsMensagensController } from './os-mensagens.controller';
import { OsMensagensService } from './os-mensagens.service';

@Module({
  controllers: [OsMensagensController],
  providers: [OsMensagensService, MediaStorageService],
})
export class OsMensagensModule {}
