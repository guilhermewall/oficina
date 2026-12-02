import { IsOptional, IsString, IsUUID } from 'class-validator';

export class DefinirDiagnosticoDto {
  @IsUUID()
  @IsOptional()
  mecanicoId?: string;

  @IsString()
  @IsOptional()
  comentario?: string;
}
