import { Ionicons } from '@expo/vector-icons';
import { formatPlacaExibicao, normalizePlaca } from '@oficina/shared';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import Toast from 'react-native-toast-message';

interface Props {
  value: string;
  onChangeText: (placa: string) => void;
  onBuscar: () => void;
  buscando: boolean;
}

export function PlacaSearchField({ value, onChangeText, onBuscar, buscando }: Props) {
  return (
    <View className="gap-3">
      <View>
        <Text className="mb-1.5 text-sm font-medium text-slate-700">Placa</Text>
        <TextInput
          className="rounded-xl border border-slate-200 px-4 py-4 text-center text-2xl font-bold leading-8 tracking-widest text-slate-900"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={8}
          placeholder="ABC-1234"
          placeholderTextColor="#94a3b8"
          textAlignVertical="center"
          value={formatPlacaExibicao(value)}
          onChangeText={(text) => onChangeText(normalizePlaca(text))}
        />
      </View>

      <View className="flex-row gap-2">
        <Pressable
          onPress={() => Toast.show({ type: 'info', text1: 'Leitura por câmera em breve' })}
          className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 active:bg-slate-50"
        >
          <Ionicons name="camera-outline" size={18} color="#0f172a" />
          <Text className="text-base font-medium text-slate-900">Ler pela câmera</Text>
        </Pressable>

        <Pressable
          onPress={onBuscar}
          disabled={value.length < 7 || buscando}
          className="w-14 items-center justify-center rounded-xl border border-slate-200 active:bg-slate-50 disabled:opacity-40"
        >
          {buscando ? <ActivityIndicator color="#0f172a" /> : <Ionicons name="search-outline" size={20} color="#0f172a" />}
        </Pressable>
      </View>
    </View>
  );
}
