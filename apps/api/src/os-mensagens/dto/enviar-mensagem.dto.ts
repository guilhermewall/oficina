import { IsString, MinLength } from 'class-validator';

export class EnviarMensagemDto {
  @IsString()
  @MinLength(1)
  conteudo!: string;
}
