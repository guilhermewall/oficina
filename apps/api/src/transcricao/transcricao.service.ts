import { BadRequestException, ForbiddenException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OficinasService } from '../oficinas/oficinas.service';

/**
 * Transcrição de áudio (ditado) — roda no servidor porque o Expo Go não tem
 * reconhecimento de fala on-device: não existe módulo `expo-*` de STT e as libs
 * de terceiros (@react-native-voice, expo-speech-recognition) exigem dev client.
 *
 * PROVEDOR: Gemini (plano pago). A troca de provedor acontece só aqui dentro —
 * nenhum outro ponto do sistema conhece o fornecedor de IA. Ver docs/ia.md para
 * o porquê da escolha (cláusulas ANPD, custo e uso de dados por plano).
 */
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
/** Flash-Lite: mais barato para áudio e com "thinking" desligado por padrão — raciocínio não ajuda numa transcrição. */
const MODELO = 'gemini-2.5-flash-lite';

/**
 * Teto de request do Gemini é 20 MB, mas base64 infla ~33% — daí o corte em 14 MB
 * no arquivo bruto. Acima disso seria preciso usar a Files API.
 */
const TAMANHO_MAXIMO_BYTES = 14 * 1024 * 1024;

/**
 * O expo-audio grava .m4a (container MP4 + codec AAC). A lista curta da doc do
 * Gemini não cita m4a/mp4, mas o SDK oficial do Google tem testes enviando .m4a
 * como `audio/mp4`, e o Firebase AI Logic documenta os dois — por isso
 * normalizamos tudo que é m4a para `audio/mp4`, que é o rótulo com evidência.
 */
const NORMALIZACAO_MIME: Record<string, string> = {
  'audio/m4a': 'audio/mp4',
  'audio/x-m4a': 'audio/mp4',
  'audio/mp4': 'audio/mp4',
  'audio/aac': 'audio/aac',
  'audio/mpeg': 'audio/mp3',
  'audio/mp3': 'audio/mp3',
  'audio/wav': 'audio/wav',
  'audio/x-wav': 'audio/wav',
  'audio/ogg': 'audio/ogg',
  'audio/flac': 'audio/flac',
};

const INSTRUCAO_SISTEMA =
  'Você transcreve áudio de clientes de oficina mecânica relatando problemas no veículo. ' +
  'Responda APENAS com a transcrição literal do que foi falado, em português. ' +
  'Não adicione comentários, títulos, aspas ou qualquer texto seu. ' +
  'Se o áudio estiver inaudível ou vazio, responda com uma string vazia.';

interface RespostaGemini {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }>;
  promptFeedback?: { blockReason?: string };
}

@Injectable()
export class TranscricaoService {
  private readonly logger = new Logger(TranscricaoService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly oficinasService: OficinasService,
  ) {}

  async transcrever(arquivo: Express.Multer.File, oficinaId: string): Promise<{ texto: string }> {
    // Porteiro: nenhum dado de cliente sai daqui sem opt-in explícito da oficina.
    if (!(await this.oficinasService.iaEstaAtivada(oficinaId))) {
      throw new ForbiddenException('Recursos de IA não estão autorizados para esta oficina');
    }
    if (!arquivo) {
      throw new BadRequestException('Envie o arquivo de áudio no campo "file"');
    }
    if (arquivo.size > TAMANHO_MAXIMO_BYTES) {
      throw new BadRequestException('Áudio muito longo — grave um trecho menor');
    }

    const mimeType = NORMALIZACAO_MIME[arquivo.mimetype];
    if (!mimeType) {
      throw new BadRequestException(`Formato de áudio não aceito: ${arquivo.mimetype}`);
    }

    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'Transcrição de voz não está configurada no servidor (falta GEMINI_API_KEY)',
      );
    }

    const corpo = {
      system_instruction: { parts: [{ text: INSTRUCAO_SISTEMA }] },
      contents: [
        {
          parts: [
            { text: 'Transcreva a fala deste áudio.' },
            { inline_data: { mime_type: mimeType, data: arquivo.buffer.toString('base64') } },
          ],
        },
      ],
    };

    let resposta: Response;
    try {
      resposta = await fetch(`${GEMINI_URL}/${MODELO}:generateContent`, {
        method: 'POST',
        headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo),
      });
    } catch (e) {
      this.logger.error(`Falha de rede ao chamar o Gemini: ${String(e)}`);
      throw new ServiceUnavailableException('Não foi possível falar com o serviço de transcrição');
    }

    if (!resposta.ok) {
      // O corpo de erro pode ecoar a chave — logamos truncado e não devolvemos ao app.
      const detalhe = await resposta.text().catch(() => '');
      this.logger.error(`Gemini respondeu ${resposta.status}: ${detalhe.slice(0, 500)}`);
      throw new ServiceUnavailableException('O serviço de transcrição não conseguiu processar este áudio');
    }

    const dados = (await resposta.json()) as RespostaGemini;

    if (dados.promptFeedback?.blockReason) {
      this.logger.warn(`Gemini bloqueou o áudio: ${dados.promptFeedback.blockReason}`);
      throw new BadRequestException('O áudio foi recusado pelo filtro de conteúdo do provedor');
    }

    const texto = (dados.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '').trim();
    return { texto };
  }
}
