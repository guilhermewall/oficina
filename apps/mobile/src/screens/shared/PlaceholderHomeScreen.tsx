import { ROLE_LABELS } from '@oficina/shared';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';

/**
 * Home genérica pros papéis que ainda não têm tela própria
 * (Financeiro, Compras, Vendas, Auxiliar — tabs a confirmar).
 */
export function PlaceholderHomeScreen() {
  const usuario = useAuthStore((state) => state.usuario);

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      <View className="flex-1 gap-6 px-6 py-8">
        <View>
          <Text className="text-2xl font-bold text-slate-900">Olá, {usuario?.nome}</Text>
          {usuario ? <Text className="mt-1 text-base text-slate-500">{ROLE_LABELS[usuario.role]}</Text> : null}
        </View>

        <View className="flex-1 items-center justify-center">
          <Text className="text-base text-slate-400">Tela em construção para este perfil.</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
