import type { OSMidiaTipo } from '@prisma/client';

interface MediaRule {
  maxBytes: number;
  allowedMimeTypes: string[];
}

export const MEDIA_RULES: Record<OSMidiaTipo, MediaRule> = {
  FOTO_ENTRADA: { maxBytes: 15 * 1024 * 1024, allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] },
  FOTO_AVARIA: { maxBytes: 15 * 1024 * 1024, allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] },
  VIDEO_ENTRADA: { maxBytes: 150 * 1024 * 1024, allowedMimeTypes: ['video/mp4', 'video/quicktime'] },
  AUDIO_RECLAMACAO: {
    maxBytes: 20 * 1024 * 1024,
    allowedMimeTypes: ['audio/mp4', 'audio/m4a', 'audio/mpeg', 'audio/x-m4a'],
  },
  ASSINATURA_ENTRADA: { maxBytes: 2 * 1024 * 1024, allowedMimeTypes: ['image/png', 'image/jpeg'] },
  ASSINATURA_APROVACAO: { maxBytes: 2 * 1024 * 1024, allowedMimeTypes: ['image/png', 'image/jpeg'] },
  ASSINATURA_CHECKLIST: { maxBytes: 2 * 1024 * 1024, allowedMimeTypes: ['image/png', 'image/jpeg'] },
};

export const FOTO_ENTRADA_SLOT_CHAVES = [
  'FRENTE',
  'TRASEIRA',
  'LATERAL_DIREITA',
  'LATERAL_ESQUERDA',
  'PAINEL_KM',
  'MOTOR',
] as const;
