import { Ionicons } from '@expo/vector-icons';
import { isAxiosError } from 'axios';
import { AudioModule, RecordingPresets, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useTranscreverAudioMutation } from '../../../services/api/transcricaoApi';
import { useEntradaWizardStore } from '../../../store/entradaWizardStore';

function formatDuracao(ms: number): string {
  const totalSegundos = Math.floor(ms / 1000);
  const minutos = Math.floor(totalSegundos / 60);
  const segundos = totalSegundos % 60;
  return `${minutos}:${segundos.toString().padStart(2, '0')}`;
}

interface Props {
  /** Recebe o texto ditado — o áudio segue anexado à OS de qualquer forma. */
  onTranscrito?: (texto: string) => void;
}

export function GravadorAudio({ onTranscrito }: Props) {
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder);
  const [gravado, setGravado] = useState(false);
  const audioUri = useEntradaWizardStore((state) => state.audioReclamacaoUri);
  const setAudioReclamacaoUri = useEntradaWizardStore((state) => state.setAudioReclamacaoUri);
  const transcrever = useTranscreverAudioMutation();

  async function iniciarGravacao() {
    const status = await AudioModule.requestRecordingPermissionsAsync();
    if (!status.granted) {
      Toast.show({ type: 'error', text1: 'Permissão de microfone negada' });
      return;
    }
    setGravado(false);
    await audioRecorder.prepareToRecordAsync();
    audioRecorder.record();
  }

  async function pararGravacao() {
    await audioRecorder.stop();
    const uri = audioRecorder.uri;
    setAudioReclamacaoUri(uri);
    setGravado(true);
    if (uri && onTranscrito) {
      transcreverAudio(uri);
    }
  }

  function transcreverAudio(uri: string) {
    transcrever.mutate(
      { uri },
      {
        onSuccess: ({ texto }) => {
          if (!texto) {
            Toast.show({ type: 'info', text1: 'Não entendi o áudio — tente falar mais perto' });
            return;
          }
          onTranscrito?.(texto);
          Toast.show({ type: 'success', text1: 'Reclamação preenchida pelo áudio' });
        },
        onError: (e) => {
          // O áudio continua gravado e anexado — só a transcrição falhou.
          const mensagem = isAxiosError(e) ? (e.response?.data as { message?: string })?.message : undefined;
          Toast.show({ type: 'error', text1: mensagem ?? 'Não foi possível transcrever o áudio' });
        },
      },
    );
  }

  function remover() {
    setAudioReclamacaoUri(null);
    setGravado(false);
  }

  if (audioUri && gravado) {
    return (
      <View className="flex-row items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
        {transcrever.isPending ? (
          <ActivityIndicator color="#0f172a" />
        ) : (
          <Ionicons name="musical-notes-outline" size={18} color="#0f172a" />
        )}
        <Text className="flex-1 text-sm text-slate-700">
          {transcrever.isPending ? 'Transcrevendo o áudio...' : 'Áudio da reclamação gravado'}
        </Text>
        {!transcrever.isPending && onTranscrito ? (
          <Pressable onPress={() => transcreverAudio(audioUri)} hitSlop={8} className="px-1">
            <Ionicons name="refresh-outline" size={18} color="#0f172a" />
          </Pressable>
        ) : null}
        <Pressable onPress={remover} hitSlop={8} disabled={transcrever.isPending}>
          <Ionicons name="trash-outline" size={18} color={transcrever.isPending ? '#cbd5e1' : '#dc2626'} />
        </Pressable>
      </View>
    );
  }

  return (
    <Pressable
      onPress={recorderState.isRecording ? pararGravacao : iniciarGravacao}
      className={`flex-row items-center justify-center gap-2 rounded-xl border py-3 active:bg-slate-50 ${
        recorderState.isRecording ? 'border-red-300 bg-red-50' : 'border-slate-200'
      }`}
    >
      <Ionicons
        name={recorderState.isRecording ? 'stop-circle-outline' : 'mic-outline'}
        size={18}
        color={recorderState.isRecording ? '#dc2626' : '#0f172a'}
      />
      <Text className={`text-base font-medium ${recorderState.isRecording ? 'text-red-600' : 'text-slate-900'}`}>
        {recorderState.isRecording
          ? `Gravando ${formatDuracao(recorderState.durationMillis)}`
          : onTranscrito
            ? 'Ditar reclamação'
            : 'Gravar áudio'}
      </Text>
    </Pressable>
  );
}
