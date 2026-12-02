import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { useAnimatedNumber } from '../../../shared/useAnimatedNumber';

interface Props {
  vendidas: number;
  disponiveis: number;
  utilizacaoPct: number;
  metaPct: number;
  /** Muda quando o contexto muda de verdade (ex: período) — só aí reinicia do zero. */
  resetKey?: unknown;
}

export function HorasUtilizadasCard({ vendidas, disponiveis, utilizacaoPct, metaPct, resetKey }: Props) {
  const vendidasAnimadas = useAnimatedNumber(vendidas, resetKey);
  const disponiveisAnimadas = useAnimatedNumber(disponiveis, resetKey);
  const progressoAnimado = useAnimatedNumber(Math.min(100, utilizacaoPct), resetKey);
  const abaixoDaMeta = utilizacaoPct < metaPct;

  return (
    <View className="gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-4">
      <View className="flex-row items-center gap-2">
        <Ionicons name="time-outline" size={16} color="#0f172a" />
        <Text className="text-sm font-semibold text-slate-900">Horas vendidas × utilizadas</Text>
      </View>
      <Text className="text-2xl font-bold text-slate-900">
        {Math.round(vendidasAnimadas)}{' '}
        <Text className="text-sm font-normal text-slate-400">vendidas de {Math.round(disponiveisAnimadas)} disponíveis</Text>
      </Text>
      <View className="h-2.5 justify-center overflow-hidden rounded-full bg-slate-100">
        <View
          className={`h-full rounded-full ${abaixoDaMeta ? 'bg-amber-500' : 'bg-blue-900'}`}
          style={{ width: `${progressoAnimado}%` }}
        />
        <View
          pointerEvents="none"
          className="absolute top-0 h-full w-0.5 bg-slate-900"
          style={{ left: `${Math.min(100, metaPct)}%` }}
        />
      </View>
      <Text className="text-xs text-slate-500">
        utilização {utilizacaoPct.toFixed(0)}% · meta {metaPct.toFixed(0)}%
      </Text>
    </View>
  );
}
