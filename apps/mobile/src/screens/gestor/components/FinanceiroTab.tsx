import type { FinanceiroResumo } from '@oficina/shared';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { ComposicaoVendaCard } from './financeiro/ComposicaoVendaCard';
import { OndeMargemVazaCard } from './financeiro/OndeMargemVazaCard';

interface Props {
  financeiro: FinanceiroResumo | undefined;
  isLoading: boolean;
  ocorrenciaResolvendoId: string | null;
  onAbrirOS: (ordemServicoId: string) => void;
  onResolverOcorrencia: (id: string) => void;
}

export function FinanceiroTab({ financeiro, isLoading, ocorrenciaResolvendoId, onAbrirOS, onResolverOcorrencia }: Props) {
  if (isLoading || !financeiro) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator color="#0f172a" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }} className="flex-1">
      <ComposicaoVendaCard total={financeiro.venda.total} pecas={financeiro.venda.pecas} maoDeObra={financeiro.venda.maoDeObra} />
      <OndeMargemVazaCard
        vazamentos={financeiro.vazamentos}
        totalRecuperavel={financeiro.totalRecuperavel}
        ocorrenciaResolvendoId={ocorrenciaResolvendoId}
        onAbrir={onAbrirOS}
        onResolver={onResolverOcorrencia}
      />
    </ScrollView>
  );
}
