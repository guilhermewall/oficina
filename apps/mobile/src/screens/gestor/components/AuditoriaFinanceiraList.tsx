import { Ionicons } from '@expo/vector-icons';
import { formatPlacaExibicao, type AuditoriaOcorrenciaResumo, type AuditoriaRegraTipo } from '@oficina/shared';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { formatarMoeda } from '../../../shared/moeda';

const LABEL_POR_TIPO: Record<AuditoriaRegraTipo, string> = {
  PECA_MARGEM_ABAIXO_MINIMO: 'Peça abaixo da margem mínima',
  OS_MARGEM_GERAL_ABAIXO_MINIMO: 'OS abaixo da margem mínima',
  DESVIO_HORAS_ACIMA_TOLERANCIA: 'Desvio de horas acima da tolerância',
};

interface Props {
  ocorrencias: AuditoriaOcorrenciaResumo[];
  ocorrenciaResolvendoId: string | null;
  onAbrirOS: (ordemServicoId: string) => void;
  onResolver: (id: string) => void;
}

export function AuditoriaFinanceiraList({ ocorrencias, ocorrenciaResolvendoId, onAbrirOS, onResolver }: Props) {
  if (ocorrencias.length === 0) {
    return (
      <View className="items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-8">
        <Ionicons name="shield-checkmark-outline" size={22} color="#16a34a" />
        <Text className="text-sm text-slate-500">Nenhuma ocorrência pendente</Text>
      </View>
    );
  }

  return (
    <View className="gap-3">
      {ocorrencias.map((ocorrencia) => (
        <View key={ocorrencia.id} className="gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-4">
          <Pressable onPress={() => onAbrirOS(ocorrencia.ordemServicoId)} className="flex-row items-center justify-between">
            <Text className="text-sm font-bold text-slate-900">
              {formatPlacaExibicao(ocorrencia.veiculoPlaca)} · OS #{ocorrencia.ordemServicoNumero}
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#94a3b8" />
          </Pressable>
          <Text className="text-xs font-semibold uppercase text-red-600">{LABEL_POR_TIPO[ocorrencia.tipo]}</Text>
          <Text className="text-sm text-slate-700">{ocorrencia.descricao}</Text>
          {ocorrencia.impactoValor !== null ? (
            <Text className="text-sm font-semibold text-slate-900">Impacto: {formatarMoeda(ocorrencia.impactoValor)}</Text>
          ) : null}
          <Pressable
            onPress={() => onResolver(ocorrencia.id)}
            disabled={ocorrenciaResolvendoId === ocorrencia.id}
            className="items-center rounded-lg bg-slate-100 py-2.5 active:bg-slate-200 disabled:opacity-50"
          >
            {ocorrenciaResolvendoId === ocorrencia.id ? (
              <ActivityIndicator color="#0f172a" />
            ) : (
              <Text className="text-sm font-semibold text-slate-900">Marcar resolvido</Text>
            )}
          </Pressable>
        </View>
      ))}
    </View>
  );
}
