import type { OSPrecisaDeVoceResumo, TipoMotivoOSPrecisaDeVoce } from '@oficina/shared';
import { formatPlacaExibicao } from '@oficina/shared';
import { Pressable, Text, View } from 'react-native';
import { formatarMoeda } from '../../../../shared/moeda';

type Severidade = 'critico' | 'custo' | 'atencao';

const SEVERIDADE_POR_TIPO: Record<TipoMotivoOSPrecisaDeVoce, Severidade> = {
  aprovacao_pendente: 'critico',
  execucao_atrasada: 'critico',
  margem_abaixo_meta: 'atencao',
  peca_atrasada: 'custo',
  peca_nao_faturada: 'critico',
};

const ACAO_POR_TIPO: Record<TipoMotivoOSPrecisaDeVoce, { label: string; primaria: boolean }> = {
  aprovacao_pendente: { label: 'Cobrar', primaria: true },
  execucao_atrasada: { label: 'Ver', primaria: false },
  margem_abaixo_meta: { label: 'Ver', primaria: false },
  peca_atrasada: { label: 'Cobrar', primaria: true },
  peca_nao_faturada: { label: 'Cobrar', primaria: true },
};

const FAIXA_POR_SEVERIDADE: Record<Severidade, string> = {
  critico: '#DC2626',
  custo: '#EA580C',
  atencao: '#F59E0B',
};

interface Props {
  itens: OSPrecisaDeVoceResumo[];
  onAbrir: (ordemServicoId: string) => void;
}

export function PrecisaDeVoceCard({ itens, onAbrir }: Props) {
  const top3 = [...itens].sort((a, b) => b.valor - a.valor).slice(0, 3);

  return (
    <View className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <View className="flex-row items-center gap-2 border-b border-slate-100 px-3.5 py-3">
        <View className="h-1.5 w-1.5 rounded-full bg-red-600" />
        <Text className="flex-1 text-[13px] font-semibold text-slate-900">Precisa de você agora</Text>
        <Text className="text-xs font-semibold text-red-700">{top3.length}</Text>
      </View>

      {top3.length === 0 ? (
        <Text className="px-3.5 py-5 text-center text-sm text-slate-400">Nada travado agora</Text>
      ) : (
        top3.map((item, indice) => {
          const severidade = SEVERIDADE_POR_TIPO[item.tipo];
          const acao = ACAO_POR_TIPO[item.tipo];
          return (
            <Pressable
              key={`${item.tipo}-${item.ordemServicoId}`}
              onPress={() => onAbrir(item.ordemServicoId)}
              className={`flex-row items-center gap-3 px-3.5 py-3 active:bg-slate-50 ${indice > 0 ? 'border-t border-slate-100' : ''}`}
              style={{ borderLeftWidth: 3, borderLeftColor: FAIXA_POR_SEVERIDADE[severidade] }}
            >
              <View className="flex-1">
                <Text className="text-[13.5px] font-semibold text-slate-900" numberOfLines={1}>
                  {item.motivo}
                </Text>
                <Text className="mt-0.5 text-xs text-slate-500">
                  {formatPlacaExibicao(item.veiculoPlaca)} · {formatarMoeda(item.valor)}
                </Text>
              </View>
              <View className={`rounded-lg px-2.5 py-2 ${acao.primaria ? 'bg-slate-900' : 'border border-slate-200'}`}>
                <Text className={`text-xs font-semibold ${acao.primaria ? 'text-white' : 'text-slate-700'}`}>{acao.label}</Text>
              </View>
            </Pressable>
          );
        })
      )}
    </View>
  );
}
