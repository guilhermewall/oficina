import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ROLE_LABELS } from '@oficina/shared';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { MaisStackParamList } from '../../navigation/types';
import { useLogoutMutation } from '../../services/api/authApi';
import { useAuthStore } from '../../store/authStore';

type Props = NativeStackScreenProps<MaisStackParamList, 'Mais'>;

export function MaisScreen({ navigation }: Props) {
  const usuario = useAuthStore((state) => state.usuario);
  const logoutMutation = useLogoutMutation();
  const podeVerCustoFuncionario = usuario?.role === 'FINANCEIRO' || usuario?.role === 'PROPRIETARIO';

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      <View className="flex-1 gap-6 px-6 py-8">
        <View>
          <Text className="text-2xl font-bold text-slate-900">{usuario?.nome}</Text>
          {usuario ? <Text className="mt-1 text-base text-slate-500">{ROLE_LABELS[usuario.role]}</Text> : null}
        </View>

        {podeVerCustoFuncionario ? (
          <Pressable
            onPress={() => navigation.navigate('Funcionarios')}
            className="flex-row items-center justify-between rounded-xl border border-slate-200 px-4 py-4 active:bg-slate-50"
          >
            <View className="flex-row items-center gap-3">
              <Ionicons name="cash-outline" size={20} color="#0f172a" />
              <Text className="text-base font-medium text-slate-900">Custo de funcionários</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </Pressable>
        ) : null}

        <View className="flex-1" />

        <Pressable
          onPress={() => logoutMutation.mutate()}
          className="items-center rounded-xl border border-slate-200 py-4 active:bg-slate-50"
        >
          <Text className="text-base font-semibold text-slate-700">Sair</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
