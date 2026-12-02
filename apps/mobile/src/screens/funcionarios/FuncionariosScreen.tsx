import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { MaisStackParamList } from '../../navigation/types';
import { useFuncionariosCustoQuery } from '../../services/api/funcionariosApi';
import { formatarMoeda } from '../../shared/moeda';

type Props = NativeStackScreenProps<MaisStackParamList, 'Funcionarios'>;

export function FuncionariosScreen({ navigation }: Props) {
  const funcionarios = useFuncionariosCustoQuery();

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      <View className="flex-row items-center gap-3 border-b border-slate-100 px-4 py-3">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8} className="p-1">
          <Ionicons name="arrow-back" size={22} color="#0f172a" />
        </Pressable>
        <Text className="text-lg font-bold text-slate-900">Custo de funcionários</Text>
      </View>

      {funcionarios.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#0f172a" />
        </View>
      ) : (
        <FlatList
          data={funcionarios.data ?? []}
          keyExtractor={(item) => item.usuarioId}
          contentContainerStyle={{ padding: 24, gap: 12 }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => navigation.navigate('FuncionarioCustoForm', { usuarioId: item.usuarioId, usuarioNome: item.usuarioNome })}
              className="gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-4 active:bg-slate-50"
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-base font-bold text-slate-900">{item.usuarioNome}</Text>
                <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
              </View>
              {item.custoVigente ? (
                <Text className="text-sm text-slate-600">
                  {formatarMoeda(item.custoVigente.custoMensalTotal)} / mês ·{' '}
                  {formatarMoeda(item.custoVigente.custoHoraProdutiva)}/hora
                </Text>
              ) : (
                <Text className="text-sm text-amber-600">Sem custo cadastrado</Text>
              )}
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}
