import { Ionicons } from '@expo/vector-icons';
import type { OSAvariaResumo } from '@oficina/shared';
import * as ImagePicker from 'expo-image-picker';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useAdicionarAvariaMutation, useMarcarAvariaMutation, useUploadMidiaMutation } from '../../../services/api/ordensServicoApi';
import { AVARIAS_CATALOGO } from '../constants';

interface FotoAvariaButtonProps {
  ordemServicoId: string;
  avaria: OSAvariaResumo;
}

function FotoAvariaButton({ ordemServicoId, avaria }: FotoAvariaButtonProps) {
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
      nomeArquivo: foto.fileName ?? `avaria-${avaria.id}.jpg`,
      tipo: 'FOTO_AVARIA',
      osAvariaId: avaria.id,
    });
  }

  return (
    <Pressable onPress={capturar} disabled={uploadMidia.isPending} hitSlop={8} className="flex-row items-center gap-1.5">
      {uploadMidia.isPending ? (
        <ActivityIndicator color="#0f172a" size="small" />
      ) : (
        <Ionicons name="camera-outline" size={16} color="#0f172a" />
      )}
      <Text className="text-xs text-slate-500">{avaria.midias.length} fotos</Text>
    </Pressable>
  );
}

interface Props {
  ordemServicoId: string;
  avarias: OSAvariaResumo[];
}

export function AvariasChecklist({ ordemServicoId, avarias }: Props) {
  const adicionarAvaria = useAdicionarAvariaMutation(ordemServicoId);
  const marcarAvaria = useMarcarAvariaMutation(ordemServicoId);

  const descricoesJaAdicionadas = new Set(avarias.map((a) => a.descricao));
  const catalogoDisponivel = AVARIAS_CATALOGO.filter((d) => !descricoesJaAdicionadas.has(d));

  // Título fica no cabeçalho da SecaoEntrada que envolve este checklist.
  return (
    <View className="gap-3">
      {avarias.length > 0 ? (
        <View className="gap-2">
          {avarias.map((avaria) => (
            <View key={avaria.id} className="flex-row items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
              <Pressable
                onPress={() => !avaria.marcada && marcarAvaria.mutate(avaria.id)}
                hitSlop={8}
                disabled={avaria.marcada}
              >
                <Ionicons
                  name={avaria.marcada ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={avaria.marcada ? '#0f172a' : '#94a3b8'}
                />
              </Pressable>
              <Text className="flex-1 text-sm text-slate-900">{avaria.descricao}</Text>
              {avaria.marcada ? (
                <FotoAvariaButton ordemServicoId={ordemServicoId} avaria={avaria} />
              ) : (
                <Pressable onPress={() => marcarAvaria.mutate(avaria.id)}>
                  <Text className="text-sm font-medium text-slate-900">Marcar</Text>
                </Pressable>
              )}
            </View>
          ))}
        </View>
      ) : null}

      {catalogoDisponivel.length > 0 ? (
        <View className="gap-1.5">
          <Text className="text-sm font-medium text-slate-700">Adicionar avaria</Text>
          <View className="flex-row flex-wrap gap-2">
            {catalogoDisponivel.map((descricao) => (
              <Pressable
                key={descricao}
                onPress={() => adicionarAvaria.mutate({ descricao, origem: 'CATALOGO' })}
                className="rounded-full border border-slate-200 px-3 py-1.5 active:bg-slate-50"
              >
                <Text className="text-sm text-slate-700">{descricao}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
