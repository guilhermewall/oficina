import { formatPlacaExibicao, type OrdemServicoResumo } from '@oficina/shared';
import { Pressable, Text, View } from 'react-native';
import { tempoRelativo } from '../../../shared/tempo';
import { bordaPorPrioridade } from './cardEstilo';

interface Props {
  os: OrdemServicoResumo;
  onAbrir: () => void;
}

export function OSCardPreExecucao({ os, onAbrir }: Props) {
  return (
    <View className={`gap-2.5 rounded-2xl bg-white px-4 py-4 shadow-sm ${bordaPorPrioridade(os.prioridade)}`}>
      <View className="flex-row items-center justify-between">
        <Text className="text-xl font-bold text-slate-900">{formatPlacaExibicao(os.veiculo.placa)}</Text>
        <Text className="text-sm text-slate-400">#{os.numero}</Text>
      </View>
      <Text className="text-base text-slate-600">
        {[os.veiculo.marca, os.veiculo.modelo].filter(Boolean).join(' ')} · {os.cliente.nome}
      </Text>

      <View className="flex-row items-center justify-between pt-1">
        <Text className="text-sm text-slate-400">Entrada {tempoRelativo(os.statusDesde)}</Text>
        <Pressable onPress={onAbrir} className="rounded-lg bg-slate-100 px-3.5 py-2 active:bg-slate-200">
          <Text className="text-sm font-semibold text-slate-900">Abrir OS</Text>
        </Pressable>
      </View>
    </View>
  );
}
