import { IsInt, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class AdicionarCotacaoDto {
  @IsUUID()
  @IsOptional()
  fornecedorId?: string;

  @IsString()
  @IsOptional()
  fornecedorNome?: string;

  @IsNumber()
  @Min(0)
  preco!: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  prazoHoras?: number;
}
