import { IsEnum, IsOptional, IsString } from 'class-validator';
import { OSAvariaOrigem } from '@prisma/client';

export class CriarAvariaDto {
  @IsString()
  descricao!: string;

  @IsEnum(OSAvariaOrigem)
  @IsOptional()
  origem?: OSAvariaOrigem;
}
