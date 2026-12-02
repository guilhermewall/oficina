import { Text, View } from 'react-native';
import { formatarMoeda } from '../../../../shared/moeda';

interface Props {
  total: number;
  pecas: number;
  maoDeObra: number;
}

export function ComposicaoVendaCard({ total, pecas, maoDeObra }: Props) {
  const pctPecas = total > 0 ? (pecas / total) * 100 : 0;
  const pctMaoDeObra = total > 0 ? (maoDeObra / total) * 100 : 0;

  return (
    <View className="rounded-2xl border border-slate-200 bg-white p-4">
      <Text className="text-[13px] font-semibold text-slate-900">Composição da venda</Text>
      <Text className="mt-2 text-[25px] font-semibold leading-tight text-slate-900">{formatarMoeda(total)}</Text>

      {total > 0 ? (
        <View className="mt-3.5 h-3 flex-row overflow-hidden rounded-full bg-slate-100">
          <View style={{ width: `${pctPecas}%` }} className="h-full bg-blue-600" />
          <View style={{ width: `${pctMaoDeObra}%` }} className="h-full bg-blue-400" />
        </View>
      ) : null}

      <View className="mt-3 gap-2">
        <View className="flex-row items-center gap-2">
          <View className="h-2.5 w-2.5 rounded-sm bg-blue-600" />
          <Text className="flex-1 text-xs text-slate-600">Peças</Text>
          <Text className="text-xs font-semibold text-slate-900">{formatarMoeda(pecas)}</Text>
        </View>
        <View className="flex-row items-center gap-2">
          <View className="h-2.5 w-2.5 rounded-sm bg-blue-400" />
          <Text className="flex-1 text-xs text-slate-600">Mão de obra</Text>
          <Text className="text-xs font-semibold text-slate-900">{formatarMoeda(maoDeObra)}</Text>
        </View>
      </View>
    </View>
  );
}
