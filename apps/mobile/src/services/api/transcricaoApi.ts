import type { TranscricaoResposta } from '@oficina/shared';
import { useMutation } from '@tanstack/react-query';
import { apiClient } from './client';

interface TranscreverInput {
  uri: string;
  mimeType?: string;
  nomeArquivo?: string;
}

/**
 * Manda o áudio gravado pro backend transcrever. Roda no servidor porque o
 * Expo Go não tem reconhecimento de fala on-device (ver TranscricaoService).
 */
export function useTranscreverAudioMutation() {
  return useMutation({
    // O expo-audio grava .m4a (container MP4 + AAC). Declaramos como audio/mp4:
    // é o rótulo que o Gemini reconhece — "audio/m4a" não passa na validação dele.
    mutationFn: async ({ uri, mimeType = 'audio/mp4', nomeArquivo = 'reclamacao.m4a' }: TranscreverInput) => {
      const formData = new FormData();
      formData.append('file', { uri, name: nomeArquivo, type: mimeType } as unknown as Blob);

      const { data } = await apiClient.post<TranscricaoResposta>('/transcricao/audio', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    },
  });
}
