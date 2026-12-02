import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import type { IoniconName } from '../../../shared/icon';

interface Props {
  icon: IoniconName;
  color: string;
  label: string;
  valor: string | number;
}

export function StatTile({ icon, color, label, valor }: Props) {
  return (
    <View className="flex-1 gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-sm">
      <View className="flex-row items-center gap-1.5">
        <Ionicons name={icon} size={15} color={color} />
        <Text className="text-xs font-medium text-slate-500">{label}</Text>
      </View>
      <Text className="text-2xl font-bold text-slate-900">{valor}</Text>
    </View>
  );
}
