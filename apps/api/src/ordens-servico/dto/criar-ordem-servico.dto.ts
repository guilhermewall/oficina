import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Min, ValidateNested } from 'class-validator';

class ClienteInputDto {
  @IsUUID()
  @IsOptional()
  id?: string;

  @IsString()
  @IsOptional()
  nome?: string;

  @IsString()
  @IsOptional()
  telefone?: string;
}

class VeiculoInputDto {
  @IsString()
  @IsOptional()
  marca?: string;

  @IsString()
  @IsOptional()
  modelo?: string;

  @IsInt()
  @IsOptional()
  ano?: number;

  @IsString()
  @IsOptional()
  motorizacao?: string;

  @IsString()
  @IsOptional()
  combustivel?: string;
}

export class CriarOrdemServicoDto {
  @IsString()
  placa!: string;

  @IsUUID()
  @IsOptional()
  veiculoId?: string;

  @ValidateNested()
  @Type(() => ClienteInputDto)
  cliente!: ClienteInputDto;

  @ValidateNested()
  @Type(() => VeiculoInputDto)
  @IsOptional()
  veiculo?: VeiculoInputDto;

  @IsInt()
  @Min(0)
  @IsOptional()
  kmEntrada?: number;

  @IsString()
  @IsOptional()
  combustivelEntrada?: string;

  @IsString()
  @IsOptional()
  reclamacaoCliente?: string;
}
