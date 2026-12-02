import { formatPlacaExibicao, type OrdemServicoResumo } from '@oficina/shared';
import { Pressable, Text, View } from 'react-native';
import { tempoRelativo } from '../../../shared/tempo';
import { bordaPorPrioridade } from './cardEstilo';
import { TempoProgresso } from './TempoProgresso';

function BadgeAtrasada({ atrasada }: { atrasada: boolean }) {
  return (
    <View className={`rounded-full px-2.5 py-1 ${atrasada ? 'bg-red-100' : 'bg-emerald-100'}`}>
      <Text className={`text-xs font-semibold ${atrasada ? 'text-red-700' : 'text-emerald-700'}`}>
        {atrasada ? 'Atrasada' : 'No prazo'}
      </Text>
    </View>
  );
}

function BannerPausado({ desde, motivoPausaNome }: { desde: string; motivoPausaNome: string | null }) {
  return (
    <View className="rounded-xl bg-amber-50 px-4 py-3">
      <Text className="text-sm font-medium text-amber-800">
        Parada {tempoRelativo(desde)} · {motivoPausaNome ?? 'Sem motivo'}
      </Text>
    </View>
  );
}

interface Props {
  os: OrdemServicoResumo;
  onAbrir: () => void;
}

export function OSCardExecucao({ os, onAbrir }: Props) {
  const execucao = os.execucao;

  return (
    <View className={`gap-2.5 rounded-2xl bg-white px-4 py-4 shadow-sm ${bordaPorPrioridade(os.prioridade)}`}>
      <View className="flex-row items-center justify-between">
        <Text className="text-xl font-bold text-slate-900">{formatPlacaExibicao(os.veiculo.placa)}</Text>
        <View className="flex-row items-center gap-2">
          {execucao ? <BadgeAtrasada atrasada={execucao.atrasada} /> : null}
          <Text className="text-sm text-slate-400">#{os.numero}</Text>
        </View>
      </View>
      <Text className="text-base text-slate-600">
        {[os.veiculo.marca, os.veiculo.modelo].filter(Boolean).join(' ')} · {os.cliente.nome}
      </Text>

      {execucao?.ativo?.tipo === 'PARADO' ? (
        <BannerPausado desde={execucao.ativo.desde} motivoPausaNome={execucao.ativo.motivoPausaNome} />
      ) : null}
      {execucao && execucao.ativo?.tipo !== 'PARADO' ? (
        <TempoProgresso execucao={execucao} aoVivo margem={os.margem} />
      ) : null}

      <View className="flex-row items-center justify-between pt-1">
        <Text className="text-sm text-slate-400">Em execução {tempoRelativo(os.statusDesde)}</Text>
        <Pressable onPress={onAbrir} className="rounded-lg bg-slate-100 px-3.5 py-2 active:bg-slate-200">
          <Text className="text-sm font-semibold text-slate-900">Abrir OS</Text>
        </Pressable>
      </View>
    </View>
  );
}
