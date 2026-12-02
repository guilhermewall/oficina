import type { FinanceiroVazamento } from '@oficina/shared';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { formatarMoeda } from '../../../../shared/moeda';

interface Props {
  vazamentos: FinanceiroVazamento[];
  totalRecuperavel: number;
  ocorrenciaResolvendoId: string | null;
  onAbrir: (ordemServicoId: string) => void;
  onResolver: (id: string) => void;
}

export function OndeMargemVazaCard({ vazamentos, totalRecuperavel, ocorrenciaResolvendoId, onAbrir, onResolver }: Props) {
  return (
    <View className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <Text className="border-b border-slate-100 px-3.5 py-3 text-[13px] font-semibold text-slate-900">Onde a margem vaza</Text>

      {vazamentos.length === 0 ? (
        <View className="items-center gap-2 px-4 py-6">
          <Ionicons name="shield-checkmark-outline" size={22} color="#16a34a" />
          <Text className="text-sm text-slate-400">Nenhuma ocorrência pendente</Text>
        </View>
      ) : (
        vazamentos.map((item, indice) => (
          <View key={item.id} className={`flex-row items-center gap-3 px-3.5 py-3 ${indice > 0 ? 'border-t border-slate-100' : ''}`}>
            <Pressable onPress={() => onAbrir(item.ordemServicoId)} className="flex-1">
              <Text className="text-[13px] font-medium text-slate-900">{item.titulo}</Text>
              <Text className="mt-0.5 text-[11.5px] text-slate-500" numberOfLines={2}>
                {item.contexto}
              </Text>
              <Text className="mt-1 text-[13px] font-semibold text-red-700">− {formatarMoeda(item.valor)}</Text>
            </Pressable>
            {ocorrenciaResolvendoId === item.id ? (
              <ActivityIndicator color="#0f172a" />
            ) : (
              <Pressable onPress={() => onResolver(item.id)} className="rounded-lg border border-slate-200 px-2.5 py-2">
                <Text className="text-xs font-semibold text-slate-700">Resolver</Text>
              </Pressable>
            )}
          </View>
        ))
      )}

      {vazamentos.length > 0 ? (
        <View className="flex-row items-center justify-between border-t border-slate-200 bg-slate-50 px-3.5 py-3">
          <Text className="text-xs font-semibold text-slate-700">Total recuperável</Text>
          <Text className="text-sm font-semibold text-slate-900">{formatarMoeda(totalRecuperavel)}</Text>
        </View>
      ) : null}
    </View>
  );
}
