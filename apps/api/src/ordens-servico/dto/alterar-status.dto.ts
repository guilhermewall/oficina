import { OrdemServicoStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class AlterarStatusDto {
  @IsEnum(OrdemServicoStatus)
  status!: OrdemServicoStatus;

  @IsString()
  @IsOptional()
  observacao?: string;
}
