import { IsNumber, Min } from 'class-validator';

export class AplicarPecaDto {
  @IsNumber()
  @Min(0)
  precoVendaUnitario!: number;
}
