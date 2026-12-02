import { Pressable, Text, View } from 'react-native';
import { SINTOMAS_FREQUENTES } from '../constants';

interface Props {
  onSelecionar: (sintoma: string) => void;
}

export function SintomasFrequentesChips({ onSelecionar }: Props) {
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-slate-700">Sintomas frequentes</Text>
      <View className="flex-row flex-wrap gap-2">
        {SINTOMAS_FREQUENTES.map((sintoma) => (
          <Pressable
            key={sintoma}
            onPress={() => onSelecionar(sintoma)}
            className="rounded-full border border-slate-200 px-3 py-1.5 active:bg-slate-50"
          >
            <Text className="text-sm text-slate-700">{sintoma}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
