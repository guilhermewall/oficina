import type { ExecucaoResumo, MargemResumo } from '@oficina/shared';
import { Text, View } from 'react-native';
import { useElapsedTime } from '../../../shared/useElapsedTime';
import { iniciais } from './cardEstilo';

function formatarDuracao(segundos: number): string {
  const totalMinutos = Math.round(segundos / 60);
  const horas = Math.floor(totalMinutos / 60);
  const minutos = totalMinutos % 60;
  return horas > 0 ? `${horas}h${minutos.toString().padStart(2, '0')}` : `${minutos}min`;
}

interface Props {
  execucao: ExecucaoResumo;
  /** true só no card de execução: mostra "rodando Xh" com cronômetro ao vivo. */
  aoVivo: boolean;
  /** Só existe pra família EXECUCAO (Corte 2) — finalizado não calcula margem ainda. */
  margem?: MargemResumo | null;
}

/** Barra tempo produtivo/previsto + bolinha do mecânico — usada tanto no card ao vivo quanto no finalizado. */
export function TempoProgresso({ execucao, aoVivo, margem }: Props) {
  const ativoProdutivo = aoVivo && execucao.ativo?.tipo === 'PRODUTIVO' ? execucao.ativo : null;
  const rodandoHa = useElapsedTime(ativoProdutivo?.desde ?? null);
  const progresso =
    execucao.tempoPrevistoSegundos > 0
      ? Math.min(100, (execucao.tempoProdutivoSegundos / execucao.tempoPrevistoSegundos) * 100)
      : 0;

  const pessoa = ativoProdutivo
    ? { nome: ativoProdutivo.usuarioNome, sufixo: `rodando ${rodandoHa}` }
    : execucao.mecanicoPrincipal
      ? { nome: execucao.mecanicoPrincipal.usuarioNome, sufixo: null }
      : null;

  return (
    <View className="gap-1.5">
      <View className="flex-row items-center justify-between">
        <Text className="text-sm text-slate-500">
          Tempo {formatarDuracao(execucao.tempoProdutivoSegundos)} / {formatarDuracao(execucao.tempoPrevistoSegundos)} previsto
        </Text>
        {margem?.percentual != null ? (
          <Text className={`text-sm font-semibold ${margem.abaixoDoMinimo ? 'text-red-600' : 'text-emerald-600'}`}>
            margem {margem.percentual.toFixed(0)}%
          </Text>
        ) : null}
      </View>
      <View className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <View
          className={`h-full rounded-full ${execucao.atrasada ? 'bg-red-500' : 'bg-sky-500'}`}
          style={{ width: `${progresso}%` }}
        />
      </View>
      {pessoa ? (
        <View className="flex-row items-center gap-2 pt-1">
          <View className="h-6 w-6 items-center justify-center rounded-full bg-slate-900">
            <Text className="text-xs font-bold text-white">{iniciais(pessoa.nome)}</Text>
          </View>
          <Text className="text-sm text-slate-700">
            {pessoa.nome}
            {pessoa.sufixo ? ` · ${pessoa.sufixo}` : ''}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
