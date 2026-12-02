import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class AtualizarOrdemServicoDto {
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
