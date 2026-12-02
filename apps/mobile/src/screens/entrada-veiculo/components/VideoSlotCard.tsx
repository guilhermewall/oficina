import { Ionicons } from '@expo/vector-icons';
import type { OSMidiaResumo } from '@oficina/shared';
import * as ImagePicker from 'expo-image-picker';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useUploadMidiaMutation } from '../../../services/api/ordensServicoApi';

interface Props {
  ordemServicoId: string;
  midia?: OSMidiaResumo;
}

function formatTamanho(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuracao(segundos: number): string {
  const min = Math.floor(segundos / 60);
  const seg = Math.floor(segundos % 60);
  return `${min}:${seg.toString().padStart(2, '0')}`;
}

export function VideoSlotCard({ ordemServicoId, midia }: Props) {
  const uploadMidia = useUploadMidiaMutation(ordemServicoId);

  async function capturar() {
    const permissao = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissao.granted) {
      Toast.show({ type: 'error', text1: 'Permissão de câmera negada' });
      return;
    }

    const resultado = await ImagePicker.launchCameraAsync({ mediaTypes: ['videos'], videoMaxDuration: 90 });
    if (resultado.canceled || !resultado.assets?.[0]) return;

    const video = resultado.assets[0];
    uploadMidia.mutate({
      uri: video.uri,
      mimeType: video.mimeType ?? 'video/mp4',
      nomeArquivo: video.fileName ?? 'video-entrada.mp4',
      tipo: 'VIDEO_ENTRADA',
      duracaoSegundos: video.duration ? Math.round(video.duration / 1000) : undefined,
    });
  }

  return (
    <Pressable
      onPress={capturar}
      disabled={uploadMidia.isPending}
      className={`flex-row items-center gap-3 rounded-xl border px-4 py-3 ${
        midia ? 'border-green-300 bg-green-50' : 'border-slate-200'
      }`}
    >
      {uploadMidia.isPending ? (
        <ActivityIndicator color="#0f172a" />
      ) : (
        <Ionicons name={midia ? 'checkmark-circle' : 'videocam-outline'} size={20} color={midia ? '#16a34a' : '#0f172a'} />
      )}
      <View className="flex-1">
        <Text className={`text-base font-medium ${midia ? 'text-green-800' : 'text-slate-900'}`}>
          Vídeo 360° com áudio
        </Text>
        {midia ? (
          <Text className="text-xs text-green-700">
            {midia.duracaoSegundos ? `${formatDuracao(midia.duracaoSegundos)} · ` : ''}
            {formatTamanho(midia.tamanhoBytes)} · enviado
          </Text>
        ) : (
          <Text className="text-xs text-slate-500">Toque para gravar</Text>
        )}
      </View>
    </Pressable>
  );
}
