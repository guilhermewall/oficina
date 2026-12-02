import { OSServicoPrioridade } from '@prisma/client';
import { IsDateString, IsEnum, IsOptional, IsUUID } from 'class-validator';

export class AtribuirOSServicoDto {
  @IsUUID()
  usuarioId!: string;

  @IsEnum(OSServicoPrioridade)
  @IsOptional()
  prioridade?: OSServicoPrioridade;

  @IsDateString()
  @IsOptional()
  prazo?: string;
}
