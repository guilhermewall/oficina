import { IsUUID } from 'class-validator';

export class AprovarCompraDto {
  @IsUUID()
  cotacaoId!: string;
}
