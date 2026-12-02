import { Ionicons } from '@expo/vector-icons';
import type { AuditoriaRegraTipo } from '@oficina/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useAuditoriaFinanceiraOSQuery, useResolverOcorrenciaMutation } from '../../../services/api/auditoriaFinanceiraApi';
import { formatarMoeda } from '../../../shared/moeda';

const LABEL_POR_TIPO: Record<AuditoriaRegraTipo, string> = {
  PECA_MARGEM_ABAIXO_MINIMO: 'Peça abaixo da margem mínima',
  OS_MARGEM_GERAL_ABAIXO_MINIMO: 'OS abaixo da margem mínima',
  DESVIO_HORAS_ACIMA_TOLERANCIA: 'Desvio de horas acima da tolerância',
};

interface Props {
  ordemServicoId: string;
}

export function AuditoriaFinanceiraSection({ ordemServicoId }: Props) {
  const auditoria = useAuditoriaFinanceiraOSQuery(ordemServicoId);
  const resolver = useResolverOcorrenciaMutation();
  const [resolvendoId, setResolvendoId] = useState<string | null>(null);

  const pendentes = auditoria.data?.filter((o) => o.status === 'PENDENTE') ?? [];
  if (pendentes.length === 0) return null;

  return (
    <View className="gap-3 rounded-xl bg-white px-4 py-4">
      <View className="flex-row items-center gap-2">
        <Ionicons name="warning-outline" size={16} color="#dc2626" />
        <Text className="text-sm font-semibold text-slate-900">Auditoria financeira</Text>
      </View>

      {pendentes.map((ocorrencia) => (
        <View key={ocorrencia.id} className="gap-2 border-t border-slate-100 pt-3 first:border-t-0 first:pt-0">
          <Text className="text-xs font-semibold uppercase text-red-600">{LABEL_POR_TIPO[ocorrencia.tipo]}</Text>
          <Text className="text-sm text-slate-700">{ocorrencia.descricao}</Text>
          {ocorrencia.impactoValor !== null ? (
            <Text className="text-sm font-semibold text-slate-900">Impacto: {formatarMoeda(ocorrencia.impactoValor)}</Text>
          ) : null}
          <Pressable
            onPress={() => {
              setResolvendoId(ocorrencia.id);
              resolver.mutate(ocorrencia.id, { onSettled: () => setResolvendoId(null) });
            }}
            disabled={resolvendoId === ocorrencia.id}
            className="items-center rounded-lg bg-slate-100 py-2.5 active:bg-slate-200 disabled:opacity-50"
          >
            {resolvendoId === ocorrencia.id ? (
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
