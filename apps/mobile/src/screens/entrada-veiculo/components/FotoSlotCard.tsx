import { Ionicons } from '@expo/vector-icons';
import type { FotoEntradaSlot } from '@oficina/shared';
import * as ImagePicker from 'expo-image-picker';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useUploadMidiaMutation } from '../../../services/api/ordensServicoApi';

interface Props {
  ordemServicoId: string;
  slot: FotoEntradaSlot;
  label: string;
  preenchida: boolean;
}

export function FotoSlotCard({ ordemServicoId, slot, label, preenchida }: Props) {
  const uploadMidia = useUploadMidiaMutation(ordemServicoId);

  async function capturar() {
    const permissao = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissao.granted) {
      Toast.show({ type: 'error', text1: 'Permissão de câmera negada' });
      return;
    }

    const resultado = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (resultado.canceled || !resultado.assets?.[0]) return;

    const foto = resultado.assets[0];
    uploadMidia.mutate({
      uri: foto.uri,
      mimeType: foto.mimeType ?? 'image/jpeg',
      nomeArquivo: foto.fileName ?? `${slot.toLowerCase()}.jpg`,
      tipo: 'FOTO_ENTRADA',
      slot,
    });
  }

  return (
    <Pressable
      onPress={capturar}
      disabled={uploadMidia.isPending}
      className={`aspect-square flex-1 items-center justify-center gap-1 rounded-xl border ${
        preenchida ? 'border-green-300 bg-green-50' : 'border-dashed border-slate-300 bg-slate-50'
      }`}
    >
      {uploadMidia.isPending ? (
        <ActivityIndicator color="#0f172a" />
      ) : (
        <Ionicons
          name={preenchida ? 'checkmark-circle' : 'add'}
          size={22}
          color={preenchida ? '#16a34a' : '#64748b'}
        />
      )}
      <Text className={`text-xs font-medium ${preenchida ? 'text-green-700' : 'text-slate-500'}`}>{label}</Text>
    </Pressable>
  );
}
