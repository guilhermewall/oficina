import { Ionicons } from '@expo/vector-icons';
import type { PatioResumo } from '@oficina/shared';
import { Pressable, Text, View } from 'react-native';
import type { IoniconName } from '../../../shared/icon';

interface Props {
  patio: PatioResumo;
  total: number;
  onVerTodos: () => void;
}

const TILES: Array<{ chave: keyof PatioResumo; label: string; icon: IoniconName; cor: string }> = [
  { chave: 'aFazer', label: 'A fazer', icon: 'hourglass-outline', cor: '#ca8a04' },
  { chave: 'emServico', label: 'Em serviço', icon: 'construct-outline', cor: '#0284c7' },
  { chave: 'prontos', label: 'Prontos', icon: 'checkmark-circle-outline', cor: '#16a34a' },
];

export function PatioCard({ patio, total, onVerTodos }: Props) {
  return (
    <View className="gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Ionicons name="car-sport-outline" size={16} color="#0f172a" />
          <Text className="text-sm font-semibold text-slate-900">Carros no pátio</Text>
          <Text className="text-sm text-slate-400">{total}</Text>
        </View>
        <Pressable onPress={onVerTodos} hitSlop={8}>
          <Text className="text-sm font-medium text-blue-700">Ver todos</Text>
        </Pressable>
      </View>

      <View className="flex-row gap-2.5">
        {TILES.map((tile) => (
          <View key={tile.chave} className="flex-1 gap-1.5 rounded-xl bg-slate-50 px-3.5 py-3">
            <View className="flex-row items-center gap-1.5">
              <Ionicons name={tile.icon} size={15} color={tile.cor} />
              <Text className="text-xs font-medium text-slate-500" numberOfLines={1}>
                {tile.label}
              </Text>
            </View>
            <Text className="text-2xl font-bold text-slate-900">{patio[tile.chave]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
