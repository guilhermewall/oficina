import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDiagnosticosAtribuidosQuery } from '../../services/api/ordensServicoApi';
import { useServicosAtribuidosQuery } from '../../services/api/osServicosApi';
import { useAuthStore } from '../../store/authStore';
import { DiagnosticoAtribuidoCard } from './components/DiagnosticoAtribuidoCard';
import { ServicoAtribuidoCard } from './components/ServicoAtribuidoCard';

export function MecanicoHomeScreen() {
  const usuario = useAuthStore((state) => state.usuario);
  const servicos = useServicosAtribuidosQuery();
  const diagnosticos = useDiagnosticosAtribuidosQuery();

  return (
    <SafeAreaView className="flex-1 bg-slate-100" edges={['top', 'left', 'right']}>
      <View className="gap-1 bg-white px-6 pb-4 pt-4">
        <Text className="text-2xl font-bold text-slate-900">Minhas OS</Text>
        <Text className="text-sm text-slate-500">Olá, {usuario?.nome}</Text>
      </View>

      {servicos.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#0f172a" />
        </View>
      ) : (
        <FlatList
          data={servicos.data}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ServicoAtribuidoCard servico={item} />}
          ItemSeparatorComponent={() => <View className="h-3" />}
          contentContainerStyle={{ padding: 24 }}
          onRefresh={() => {
            servicos.refetch();
            diagnosticos.refetch();
          }}
          refreshing={servicos.isRefetching}
          ListHeaderComponent={
            diagnosticos.data && diagnosticos.data.length > 0 ? (
              <View className="gap-3 pb-3">
                <Text className="text-base font-bold text-slate-900">Diagnósticos pra fazer</Text>
                {diagnosticos.data.map((d) => (
                  <DiagnosticoAtribuidoCard key={d.ordemServicoId} diagnostico={d} />
                ))}
                <Text className="pt-2 text-base font-bold text-slate-900">Serviços atribuídos</Text>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <Text className="pt-6 text-center text-base text-slate-400">Nenhuma OS atribuída ainda.</Text>
          }
        />
      )}
    </SafeAreaView>
  );
}
