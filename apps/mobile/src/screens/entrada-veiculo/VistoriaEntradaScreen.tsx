import { Ionicons } from '@expo/vector-icons';
import { FOTO_ENTRADA_SLOTS, formatPlacaExibicao } from '@oficina/shared';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { EntradaStackParamList } from '../../navigation/types';
import { useOrdemServicoQuery, useUploadMidiaMutation } from '../../services/api/ordensServicoApi';
import { AssinaturaModal } from './components/AssinaturaModal';
import { AvariasChecklist } from './components/AvariasChecklist';
import { BarraAcoesEntrada } from './components/BarraAcoesEntrada';
import { FotoSlotGrid } from './components/FotoSlotGrid';
import { PassosEntrada } from './components/PassosEntrada';
import { SecaoEntrada } from './components/SecaoEntrada';
import { VideoSlotCard } from './components/VideoSlotCard';

type Props = NativeStackScreenProps<EntradaStackParamList, 'VistoriaEntrada'>;

export function VistoriaEntradaScreen({ route, navigation }: Props) {
  const { ordemServicoId } = route.params;
  const [assinaturaAberta, setAssinaturaAberta] = useState(false);
  const os = useOrdemServicoQuery(ordemServicoId);
  const uploadMidia = useUploadMidiaMutation(ordemServicoId);

  if (os.isLoading || !os.data) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-slate-100" edges={['top', 'left', 'right']}>
        <ActivityIndicator color="#0f172a" />
      </SafeAreaView>
    );
  }

  const videoMidia = os.data.midias.find((m) => m.tipo === 'VIDEO_ENTRADA');
  const assinaturaMidia = os.data.midias.find((m) => m.tipo === 'ASSINATURA_ENTRADA');
  const fotosEnviadas = new Set(os.data.midias.filter((m) => m.tipo === 'FOTO_ENTRADA').map((m) => m.slot)).size;
  const avariasMarcadas = os.data.avarias.filter((a) => a.marcada).length;
  const fotosCompletas = fotosEnviadas === FOTO_ENTRADA_SLOTS.length;

  return (
    <SafeAreaView className="flex-1 bg-slate-100" edges={['top', 'left', 'right']}>
      <View
        className="gap-4 bg-white px-6 pb-4 pt-4"
        style={{ shadowColor: '#0f172a', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 2 }, elevation: 3 }}
      >
        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-slate-900">
            <Ionicons name="camera-outline" size={20} color="white" />
          </View>
          <View className="flex-1">
            <Text className="text-2xl font-bold text-slate-900">Vistoria</Text>
            <Text className="text-sm text-slate-500">
              OS #{os.data.numero} · {formatPlacaExibicao(os.data.veiculo.placa)}
            </Text>
          </View>
        </View>

        <PassosEntrada atual={2} />
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ padding: 16, gap: 12 }}>
        <SecaoEntrada
          icone="images-outline"
          titulo="Fotos do veículo"
          descricao="Registra o estado na chegada — protege a oficina depois"
          selo={`${fotosEnviadas} de ${FOTO_ENTRADA_SLOTS.length}`}
          estado={fotosCompletas ? 'ok' : 'atencao'}
        >
          <FotoSlotGrid ordemServicoId={ordemServicoId} midias={os.data.midias} />
        </SecaoEntrada>

        <SecaoEntrada
          icone="videocam-outline"
          titulo="Vídeo 360°"
          descricao="Volta completa no carro, com áudio"
          selo={videoMidia ? 'Enviado' : 'Opcional'}
          estado={videoMidia ? 'ok' : 'pendente'}
        >
          <VideoSlotCard ordemServicoId={ordemServicoId} midia={videoMidia} />
        </SecaoEntrada>

        <SecaoEntrada
          icone="alert-circle-outline"
          titulo="Avarias já existentes"
          descricao="Marque riscos e amassados que já vieram com o carro"
          selo={avariasMarcadas > 0 ? `${avariasMarcadas} marcada${avariasMarcadas > 1 ? 's' : ''}` : 'Nenhuma'}
          estado={avariasMarcadas > 0 ? 'ok' : 'pendente'}
        >
          <AvariasChecklist ordemServicoId={ordemServicoId} avarias={os.data.avarias} />
        </SecaoEntrada>

        <SecaoEntrada
          icone="create-outline"
          titulo="Assinatura do cliente"
          descricao="Confirma que ele viu o estado registrado"
          selo={assinaturaMidia ? 'Coletada' : 'Faltando'}
          estado={assinaturaMidia ? 'ok' : 'atencao'}
        >
          <Pressable
            onPress={() => setAssinaturaAberta(true)}
            className={`flex-row items-center justify-center gap-2 rounded-xl py-3 active:opacity-80 ${
              assinaturaMidia ? 'bg-emerald-50' : 'bg-slate-100'
            }`}
          >
            <Ionicons
              name={assinaturaMidia ? 'checkmark-circle' : 'create-outline'}
              size={18}
              color={assinaturaMidia ? '#16a34a' : '#0f172a'}
            />
            <Text className={`text-base font-medium ${assinaturaMidia ? 'text-emerald-800' : 'text-slate-900'}`}>
              {assinaturaMidia ? 'Assinatura coletada' : 'Coletar assinatura'}
            </Text>
          </Pressable>
        </SecaoEntrada>
      </ScrollView>

      <BarraAcoesEntrada
        rotuloAvancar="Revisar"
        onAvancar={() => navigation.navigate('RevisaoEntrada', { ordemServicoId })}
        onVoltar={() => navigation.goBack()}
        aviso={fotosCompletas ? null : `Faltam ${FOTO_ENTRADA_SLOTS.length - fotosEnviadas} fotos`}
      />

      <AssinaturaModal
        visivel={assinaturaAberta}
        onFechar={() => setAssinaturaAberta(false)}
        onAssinado={(uri) =>
          uploadMidia.mutate({ uri, mimeType: 'image/png', nomeArquivo: 'assinatura.png', tipo: 'ASSINATURA_ENTRADA' })
        }
      />
    </SafeAreaView>
  );
}
