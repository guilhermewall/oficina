import type { OSServicoResumo } from '@oficina/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useAtribuirOSServicoMutation } from '../../../services/api/osServicosApi';
import { AtribuirMecanicoSheet } from './AtribuirMecanicoSheet';

const STATUS_LABELS: Record<OSServicoResumo['status'], string> = {
  PENDENTE: 'Pendente',
  EM_ANDAMENTO: 'Em andamento',
  PAUSADO: 'Pausado',
  CONCLUIDO: 'Concluído',
};

function formatarTempo(minutos: number): string {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return horas > 0 ? `${horas}h${resto > 0 ? resto.toString().padStart(2, '0') + 'min' : ''}` : `${resto}min`;
}

function formatarValor(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

interface Props {
  ordemServicoId: string;
  servico: OSServicoResumo;
}

export function ServicoOSRow({ ordemServicoId, servico }: Props) {
  const [sheetAberta, setSheetAberta] = useState(false);
  const atribuir = useAtribuirOSServicoMutation(servico.id, ordemServicoId);
  const atribuicaoAtiva = servico.atribuicoes[0];

  return (
    <View className="gap-2 rounded-xl bg-white px-4 py-3">
      <View className="flex-row items-start justify-between">
        <Text className="flex-1 pr-2 text-base font-medium text-slate-900">{servico.descricao}</Text>
        <Text className="text-xs font-medium text-slate-500">{STATUS_LABELS[servico.status]}</Text>
      </View>
      <Text className="text-sm text-slate-500">
        {formatarTempo(servico.tempoPrevistoMinutos)} previsto · {formatarValor(servico.valorCobrado)}
      </Text>

      {atribuicaoAtiva ? (
        <View className="flex-row items-center gap-1.5 pt-1">
          <Text className="text-sm text-slate-600">Mecânico: </Text>
          <Text className="text-sm font-semibold text-slate-900">{atribuicaoAtiva.usuarioNome}</Text>
        </View>
      ) : (
        <Pressable
          onPress={() => setSheetAberta(true)}
          disabled={atribuir.isPending}
          className="mt-1 flex-row items-center justify-center rounded-lg bg-slate-100 py-2.5 active:bg-slate-200 disabled:opacity-50"
        >
          {atribuir.isPending ? (
            <ActivityIndicator color="#0f172a" />
          ) : (
            <Text className="text-sm font-semibold text-slate-900">Atribuir mecânico</Text>
          )}
        </Pressable>
      )}

      <AtribuirMecanicoSheet
        visivel={sheetAberta}
        onFechar={() => setSheetAberta(false)}
        onSelecionar={(usuarioId) => {
          atribuir.mutate({ usuarioId });
          setSheetAberta(false);
        }}
      />
    </View>
  );
}
