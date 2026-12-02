import { Text, View } from 'react-native';

interface Props {
  osPorDia: number;
  tempoMedioHoras: number;
  horasParada: number;
}

export function TrioIndicadores({ osPorDia, tempoMedioHoras, horasParada }: Props) {
  return (
    <View className="flex-row gap-2.5">
      <View className="flex-1 rounded-[13px] border border-slate-200 bg-white p-3">
        <Text className="text-[11px] text-slate-500">OS por dia</Text>
        <Text className="mt-1.5 text-lg font-semibold text-slate-900">{osPorDia.toFixed(1)}</Text>
      </View>
      <View className="flex-1 rounded-[13px] border border-slate-200 bg-white p-3">
        <Text className="text-[11px] text-slate-500">Tempo médio</Text>
        <Text className="mt-1.5 text-lg font-semibold text-slate-900">{tempoMedioHoras.toFixed(1)}h</Text>
      </View>
      <View className="flex-1 rounded-[13px] border border-amber-200 bg-amber-50 p-3">
        <Text className="text-[11px] text-amber-800">Paradas</Text>
        <Text className="mt-1.5 text-lg font-semibold text-slate-900">{Math.round(horasParada)}h</Text>
      </View>
    </View>
  );
}
