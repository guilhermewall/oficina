import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AssinaturaModal } from '../../entrada-veiculo/components/AssinaturaModal';
import { useUploadMidiaMutation } from '../../../services/api/ordensServicoApi';

interface Props {
  ordemServicoId: string;
  assinaturaColetada: boolean;
}

export function AprovacaoClienteSection({ ordemServicoId, assinaturaColetada }: Props) {
  const [modalAberto, setModalAberto] = useState(false);
  const uploadMidia = useUploadMidiaMutation(ordemServicoId);

  return (
    <View className="gap-3 rounded-xl bg-white px-4 py-4">
      <View className="flex-row items-center gap-2">
        <Ionicons name="create-outline" size={16} color="#0f172a" />
        <Text className="text-sm font-semibold text-slate-900">Aprovação do cliente</Text>
      </View>

      {assinaturaColetada ? (
        <View className="flex-row items-center gap-2">
          <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
          <Text className="text-sm text-emerald-700">Assinatura coletada</Text>
        </View>
      ) : (
        <Text className="text-sm text-slate-500">
          Colete a assinatura do cliente aprovando o orçamento antes de avançar para "Aprovado".
        </Text>
      )}

      <Pressable
        onPress={() => setModalAberto(true)}
        className="items-center rounded-lg bg-slate-100 py-2.5 active:bg-slate-200"
      >
        <Text className="text-sm font-semibold text-slate-900">
          {assinaturaColetada ? 'Coletar novamente' : 'Coletar assinatura'}
        </Text>
      </Pressable>

      <AssinaturaModal
        visivel={modalAberto}
        onFechar={() => setModalAberto(false)}
        onAssinado={(uri) => {
          uploadMidia.mutate({ uri, mimeType: 'image/png', nomeArquivo: 'assinatura-aprovacao.png', tipo: 'ASSINATURA_APROVACAO' });
        }}
      />
    </View>
  );
}
