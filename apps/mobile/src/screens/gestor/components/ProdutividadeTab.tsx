import type { PainelResumo, ProdutividadeResumo } from '@oficina/shared';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { HorasUtilizadasCard } from './HorasUtilizadasCard';
import { EquipeCard } from './produtividade/EquipeCard';
import { TrioIndicadores } from './produtividade/TrioIndicadores';

interface Props {
  painel: Pick<PainelResumo, 'horasVendidas' | 'horasDisponiveis' | 'utilizacaoPct' | 'metaUtilizacaoPct'> | undefined;
  produtividade: ProdutividadeResumo | undefined;
  isLoading: boolean;
  resetKeyAnimacao: unknown;
}

export function ProdutividadeTab({ painel, produtividade, isLoading, resetKeyAnimacao }: Props) {
  if (isLoading || !painel || !produtividade) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator color="#0f172a" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }} className="flex-1">
      <HorasUtilizadasCard
        vendidas={painel.horasVendidas}
        disponiveis={painel.horasDisponiveis}
        utilizacaoPct={painel.utilizacaoPct}
        metaPct={painel.metaUtilizacaoPct}
        resetKey={resetKeyAnimacao}
      />

      <TrioIndicadores
        osPorDia={produtividade.osPorDia}
        tempoMedioHoras={produtividade.tempoMedioHoras}
        horasParada={produtividade.horasParada}
      />

      <View className="gap-2.5">
        <Text className="text-[11px] font-semibold tracking-wide text-slate-500">EFICIÊNCIA POR PESSOA</Text>
        {produtividade.equipe.length === 0 ? (
          <Text className="py-4 text-center text-sm text-slate-400">Nenhum mecânico com apontamento neste período</Text>
        ) : (
          <View className="gap-2.5">
            {produtividade.equipe.map((item) => (
              <EquipeCard key={item.usuarioId} item={item} />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}
