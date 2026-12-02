import { IsOptional, IsString, IsUUID } from 'class-validator';

export class PausarApontamentoDto {
  @IsUUID()
  motivoPausaId!: string;

  @IsString()
  @IsOptional()
  observacao?: string;
}
