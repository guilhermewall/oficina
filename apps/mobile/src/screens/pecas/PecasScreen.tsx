import { Ionicons } from '@expo/vector-icons';
import type { AbaPecasCompra } from '@oficina/shared';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePecasCompraQuery } from '../../services/api/pecasCompraApi';
import { formatarMoeda } from '../../shared/moeda';
import { AbaPecasTabs } from './components/AbaPecasTabs';
import { FluxoStatsBar } from './components/FluxoStatsBar';
import { PecaCompraCard } from './components/PecaCompraCard';

export function PecasScreen() {
  const [aba, setAba] = useState<AbaPecasCompra>('precisa_acao');
  const fluxo = usePecasCompraQuery(aba);
  const contagemAcao = usePecasCompraQuery('precisa_acao');

  return (
    <SafeAreaView className="flex-1 bg-slate-100" edges={['top', 'left', 'right']}>
      <View
        className="gap-4 rounded-b-3xl bg-white px-6 pb-5 pt-4"
        style={{ shadowColor: '#0f172a', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3 }}
      >
        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-slate-900">
            <Ionicons name="cube-outline" size={20} color="white" />
          </View>
          <View className="flex-1">
            <Text className="text-2xl font-bold text-slate-900">Peças e compras</Text>
            <Text className="text-sm text-slate-500">
              {fluxo.data?.totalItens ?? 0} itens em fluxo · {formatarMoeda(fluxo.data?.valorTotalEmFluxo ?? 0)}
            </Text>
          </View>
        </View>

        <FluxoStatsBar contagem={fluxo.data?.contagemPorStatus ?? {
          solicitada: 0, cotada: 0, comprada: 0, recebida: 0, aplicadaCobrada: 0, aplicadaNaoCobrada: 0,
        }} />
      </View>

      <View className="pt-4">
        <AbaPecasTabs
          selecionada={aba}
          onSelecionar={setAba}
          precisaAcaoCount={contagemAcao.data?.itens.length ?? 0}
          contagemPorStatus={
            fluxo.data?.contagemPorStatus ?? {
              solicitada: 0, cotada: 0, comprada: 0, recebida: 0, aplicadaCobrada: 0, aplicadaNaoCobrada: 0,
            }
          }
        />
      </View>

      {fluxo.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#0f172a" />
        </View>
      ) : (
        <FlatList
          data={fluxo.data?.itens ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <PecaCompraCard item={item} />}
          ItemSeparatorComponent={() => <View className="h-3" />}
          contentContainerStyle={{ padding: 24 }}
          ListEmptyComponent={<Text className="pt-6 text-center text-base text-slate-400">Nenhum item nesta aba</Text>}
        />
      )}
    </SafeAreaView>
  );
}
