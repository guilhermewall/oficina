import { IsBoolean, IsNumber, IsOptional, Min } from 'class-validator';

export class AtualizarConfiguracaoDto {
  /** Opt-in da oficina para enviar dado do cliente final a um provedor externo de IA. */
  @IsBoolean()
  @IsOptional()
  iaAtivada?: boolean;

  @IsNumber()
  @Min(0)
  @IsOptional()
  margemMinimaPecasPct?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  margemMinimaGeralPct?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  toleranciaDesvioHorasPct?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  custoOcupacaoDiariaEstimado?: number;
}
