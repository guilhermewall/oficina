import { IsDateString, IsNumber, IsOptional, Min } from 'class-validator';

export class CriarCustoFuncionarioDto {
  @IsNumber()
  @Min(0)
  salarioBase!: number;

  @IsNumber()
  @Min(0)
  encargosPct!: number;

  @IsNumber()
  @Min(0)
  provisaoFeriasPct!: number;

  @IsNumber()
  @Min(0)
  provisaoDecimoPct!: number;

  @IsNumber()
  @Min(0)
  beneficiosMensais!: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  outrosCustosMensais?: number;

  @IsNumber()
  @Min(1)
  horasProdutivasMes!: number;

  @IsDateString()
  @IsOptional()
  vigenciaInicio?: string;
}
