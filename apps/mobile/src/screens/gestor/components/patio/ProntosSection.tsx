import type { PatioProntoItem } from '@oficina/shared';
import { formatPlacaExibicao } from '@oficina/shared';
import { Pressable, Text, View } from 'react-native';

interface Props {
  itens: PatioProntoItem[];
  onAbrir: (ordemServicoId: string) => void;
}

export function ProntosSection({ itens, onAbrir }: Props) {
  if (itens.length === 0) {
    return <Text className="py-6 text-center text-sm text-slate-400">Nenhum carro pronto agora</Text>;
  }

  const ordenados = [...itens].sort((a, b) => b.diasNoPatio - a.diasNoPatio);

  return (
    <View className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {ordenados.map((item, indice) => (
        <Pressable
          key={item.ordemServicoId}
          onPress={() => onAbrir(item.ordemServicoId)}
          className={`flex-row items-center gap-3 px-3.5 py-3 active:bg-slate-50 ${indice > 0 ? 'border-t border-slate-100' : ''}`}
        >
          <View className="flex-1">
            <Text className="text-sm font-semibold text-slate-900">{formatPlacaExibicao(item.veiculoPlaca)}</Text>
            <Text className="mt-0.5 text-xs text-slate-500">OS #{item.ordemServicoNumero}</Text>
          </View>
          {item.diasNoPatio > 0 ? (
            <View className={`rounded-full px-2.5 py-1 ${item.diasNoPatio >= 2 ? 'bg-amber-50' : 'bg-slate-100'}`}>
              <Text className={`text-xs font-semibold ${item.diasNoPatio >= 2 ? 'text-amber-800' : 'text-slate-600'}`}>
                {item.diasNoPatio}d no pátio
              </Text>
            </View>
          ) : (
            <Text className="text-xs text-slate-400">pronto hoje</Text>
          )}
        </Pressable>
      ))}
    </View>
  );
}
