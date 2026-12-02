import type { PatioEmServicoItem } from '@oficina/shared';
import { formatPlacaExibicao } from '@oficina/shared';
import { Pressable, Text, View } from 'react-native';
import { tempoRelativo } from '../../../../shared/tempo';
import { BarraPrevistoRealizado } from './BarraPrevistoRealizado';

interface Props {
  item: PatioEmServicoItem;
  onAbrir: (ordemServicoId: string) => void;
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  const ultima = partes.length > 1 ? (partes.at(-1)?.[0] ?? '') : '';
  return ((partes[0]?.[0] ?? '') + ultima).toUpperCase();
}

function corBorda(pausado: boolean, atrasada: boolean): string {
  if (pausado) return 'border-amber-200 bg-amber-50';
  if (atrasada) return 'border-red-200 bg-white';
  return 'border-slate-200 bg-white';
}

export function EmServicoCard({ item, onAbrir }: Props) {
  const pausado = item.estado === 'pausado';

  return (
    <Pressable onPress={() => onAbrir(item.ordemServicoId)} className={`rounded-2xl border p-3.5 ${corBorda(pausado, item.atrasada)}`}>
      <View className="flex-row items-center gap-2">
        <Text className="text-base font-semibold text-slate-900">{formatPlacaExibicao(item.veiculoPlaca)}</Text>
        {item.atrasada ? (
          <View className="rounded-full bg-red-50 px-2 py-0.5">
            <Text className="text-[11px] font-semibold text-red-700">estourou</Text>
          </View>
        ) : null}
        <Text className="ml-auto text-xs text-slate-400">#{item.ordemServicoNumero}</Text>
      </View>

      <Text className="mt-1 text-xs text-slate-500" numberOfLines={1}>
        {[item.veiculoModelo, item.servico].filter(Boolean).join(' · ') || '—'}
      </Text>

      <View className="mt-2.5">
        <BarraPrevistoRealizado horasPrevistas={item.horasPrevistas} horasReais={item.horasReais} pausado={pausado} />
      </View>

      {pausado ? (
        <View className="mt-2.5 rounded-lg border border-amber-200 bg-white px-2.5 py-2">
          <Text className="text-xs font-medium text-amber-800" numberOfLines={1}>
            {item.motivoPausa ?? 'Pausado'}
          </Text>
        </View>
      ) : (
        <View className="mt-2.5 flex-row items-center gap-2">
          {item.mecanicoNome ? (
            <View className="h-6 w-6 items-center justify-center rounded-full bg-slate-200">
              <Text className="text-[9.5px] font-semibold text-slate-700">{iniciais(item.mecanicoNome)}</Text>
            </View>
          ) : null}
          <Text className="flex-1 text-xs text-slate-500" numberOfLines={1}>
            {item.mecanicoNome ?? 'Sem mecânico'}
            {item.rodandoDesde ? ` · rodando ${tempoRelativo(item.rodandoDesde)}` : ''}
          </Text>
          <Text className={`text-xs font-semibold ${item.atrasada ? 'text-red-700' : 'text-slate-900'}`}>
            {item.horasReais.toFixed(1)}h/{item.horasPrevistas.toFixed(1)}h
          </Text>
        </View>
      )}
    </Pressable>
  );
}
