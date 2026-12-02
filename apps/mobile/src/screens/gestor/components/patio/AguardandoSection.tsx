import type { PatioAguardandoItem } from '@oficina/shared';
import { formatPlacaExibicao } from '@oficina/shared';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

type Ordenacao = 'antigos' | 'motivo';

interface Props {
  paradosMais48h: PatioAguardandoItem[];
  fila: PatioAguardandoItem[];
  onAbrir: (ordemServicoId: string) => void;
}

const COR_SEVERIDADE: Record<PatioAguardandoItem['severidade'], { texto: string; borda: string; faixa: string }> = {
  critico: { texto: 'text-red-700', borda: 'border-red-200', faixa: '#DC2626' },
  custo: { texto: 'text-orange-700', borda: 'border-orange-200', faixa: '#EA580C' },
  atencao: { texto: 'text-amber-700', borda: 'border-amber-200', faixa: '#F59E0B' },
  neutro: { texto: 'text-slate-500', borda: 'border-slate-200', faixa: 'transparent' },
};

function Linha({ item, onAbrir, comFaixa }: { item: PatioAguardandoItem; onAbrir: (id: string) => void; comFaixa: boolean }) {
  const cor = COR_SEVERIDADE[item.severidade];
  return (
    <Pressable
      onPress={() => onAbrir(item.ordemServicoId)}
      className="flex-row items-center gap-2.5 px-3.5 py-3 active:bg-slate-50"
      style={comFaixa ? { borderLeftWidth: 3, borderLeftColor: cor.faixa } : undefined}
    >
      <View className="flex-1">
        <View className="flex-row items-baseline gap-2">
          <Text className="text-sm font-semibold text-slate-900">{formatPlacaExibicao(item.veiculoPlaca)}</Text>
          <Text className="text-xs text-slate-400" numberOfLines={1}>
            {item.veiculoModelo ?? ''}
          </Text>
        </View>
        <Text className={`mt-0.5 text-xs ${cor.texto}`} numberOfLines={1}>
          {item.tempoParadoHoras >= 24 ? `${Math.floor(item.tempoParadoHoras / 24)}d` : `${Math.round(item.tempoParadoHoras)}h`} ·{' '}
          {item.motivo}
        </Text>
      </View>
      <Text className="text-slate-300">›</Text>
    </Pressable>
  );
}

export function AguardandoSection({ paradosMais48h, fila, onAbrir }: Props) {
  const [ordenacao, setOrdenacao] = useState<Ordenacao>('antigos');

  const ordenar = (itens: PatioAguardandoItem[]) =>
    ordenacao === 'motivo' ? [...itens].sort((a, b) => a.motivo.localeCompare(b.motivo)) : itens;

  return (
    <View className="gap-2">
      <View className="flex-row gap-1.5">
        <Pressable
          onPress={() => setOrdenacao('antigos')}
          className={`rounded-full px-3 py-1.5 ${ordenacao === 'antigos' ? 'border border-slate-900 bg-white' : 'bg-white'}`}
        >
          <Text className="text-xs font-semibold text-slate-900">Mais antigos</Text>
        </Pressable>
        <Pressable
          onPress={() => setOrdenacao('motivo')}
          className={`rounded-full px-3 py-1.5 ${ordenacao === 'motivo' ? 'border border-slate-900 bg-white' : 'bg-white'}`}
        >
          <Text className="text-xs font-medium text-slate-600">Por motivo</Text>
        </Pressable>
      </View>

      {paradosMais48h.length > 0 ? (
        <View className="gap-1.5">
          <Text className="text-[11px] font-semibold tracking-wide text-red-700">PARADOS HÁ MAIS DE 48H · {paradosMais48h.length}</Text>
          <View className="overflow-hidden rounded-2xl border border-red-200 bg-white">
            {ordenar(paradosMais48h).map((item, indice) => (
              <View key={item.ordemServicoId} className={indice > 0 ? 'border-t border-slate-100' : ''}>
                <Linha item={item} onAbrir={onAbrir} comFaixa />
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {fila.length > 0 ? (
        <View className="gap-1.5">
          <Text className="text-[11px] font-semibold tracking-wide text-slate-500">NA FILA NORMAL · {fila.length}</Text>
          <View className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {ordenar(fila).map((item, indice) => (
              <View key={item.ordemServicoId} className={indice > 0 ? 'border-t border-slate-100' : ''}>
                <Linha item={item} onAbrir={onAbrir} comFaixa={false} />
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {paradosMais48h.length === 0 && fila.length === 0 ? <Text className="py-6 text-center text-sm text-slate-400">Nada aguardando agora</Text> : null}
    </View>
  );
}
