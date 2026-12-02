import { IsInt, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CriarOSServicoDto {
  @IsString()
  descricao!: string;

  @IsInt()
  @Min(1)
  tempoPrevistoMinutos!: number;

  @IsNumber()
  @Min(0)
  valorCobrado!: number;

  @IsUUID()
  @IsOptional()
  tipoServicoId?: string;
}
