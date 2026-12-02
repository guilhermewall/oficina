import { Ionicons } from '@expo/vector-icons';
import { formatPlacaExibicao, type OSPrecisaDeVoceResumo, type TipoMotivoOSPrecisaDeVoce } from '@oficina/shared';
import { Pressable, Text, View } from 'react-native';
import { formatarMoeda } from '../../../shared/moeda';

const LABEL_FILTRO: Record<TipoMotivoOSPrecisaDeVoce, string> = {
  aprovacao_pendente: 'Aguardando aprovação',
  execucao_atrasada: 'Acima do tempo previsto',
  peca_nao_faturada: 'Peças não faturadas',
  margem_abaixo_meta: 'Margem abaixo da meta',
  peca_atrasada: 'Peças atrasadas',
};

interface Props {
  itens: OSPrecisaDeVoceResumo[];
  filtroTipo: TipoMotivoOSPrecisaDeVoce | null;
  onLimparFiltro: () => void;
  onAbrir: (ordemServicoId: string) => void;
}

export function OSPrecisamDeVoceList({ itens, filtroTipo, onLimparFiltro, onAbrir }: Props) {
  if (itens.length === 0) return null;
  const itensFiltrados = filtroTipo ? itens.filter((item) => item.tipo === filtroTipo) : itens;

  return (
    <View className="gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Ionicons name="hand-left-outline" size={16} color="#0f172a" />
          <Text className="text-sm font-semibold text-slate-900">OS que precisam de você</Text>
        </View>
        <Text className="text-xs text-slate-400">{itensFiltrados.length} abertas</Text>
      </View>

      {filtroTipo ? (
        <Pressable
          onPress={onLimparFiltro}
          className="flex-row items-center gap-1.5 self-start rounded-full bg-slate-900 px-3 py-1.5"
        >
          <Text className="text-xs font-semibold text-white">{LABEL_FILTRO[filtroTipo]}</Text>
          <Ionicons name="close" size={13} color="white" />
        </Pressable>
      ) : null}

      {itensFiltrados.length === 0 ? (
        <Text className="py-2 text-center text-sm text-slate-400">Nada por aqui pra esse filtro</Text>
      ) : (
        itensFiltrados.map((item) => (
          <Pressable
            key={`${item.tipo}-${item.ordemServicoId}`}
            onPress={() => onAbrir(item.ordemServicoId)}
            className="flex-row items-center justify-between rounded-xl border border-slate-100 px-3.5 py-3 active:bg-slate-50"
          >
            <View className="flex-1 pr-2">
              <View className="flex-row items-center gap-2">
                <Text className="text-sm font-bold text-slate-900">{formatPlacaExibicao(item.veiculoPlaca)}</Text>
                <Text className="text-xs font-medium text-red-600">{item.motivo}</Text>
              </View>
              <Text className="text-xs text-slate-500">{item.statusLabel}</Text>
            </View>
            <Text className="text-sm font-semibold text-slate-900">{formatarMoeda(item.valor)}</Text>
          </Pressable>
        ))
      )}
    </View>
  );
}
