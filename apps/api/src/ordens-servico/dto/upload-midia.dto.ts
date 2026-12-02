import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { OSMidiaTipo } from '@prisma/client';
import { FOTO_ENTRADA_SLOT_CHAVES } from '../media/media.constants';

export class UploadMidiaDto {
  @IsEnum(OSMidiaTipo)
  tipo!: OSMidiaTipo;

  @IsString()
  @IsIn(FOTO_ENTRADA_SLOT_CHAVES)
  @IsOptional()
  slot?: string;

  @IsUUID()
  @IsOptional()
  osAvariaId?: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  duracaoSegundos?: number;
}
