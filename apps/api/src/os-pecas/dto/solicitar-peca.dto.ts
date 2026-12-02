import { IsInt, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class SolicitarPecaDto {
  @IsUUID()
  @IsOptional()
  pecaId?: string;

  @IsString()
  @IsOptional()
  descricaoAvulsa?: string;

  @IsString()
  @IsOptional()
  codigoReferencia?: string;

  @IsNumber()
  @Min(0.01)
  @IsOptional()
  quantidade?: number;
}
