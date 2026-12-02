import { Ionicons } from '@expo/vector-icons';
import type { PontoSerieDiaria } from '@oficina/shared';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { formatarMoeda } from '../../../shared/moeda';

const ALTURA_MAX = 90;
const LARGURA_BARRA = 22;
const GAP_VISUAL = 3;

const DIAS_SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

function formatarDiaMes(dataIso: string): string {
  const [, mes, dia] = dataIso.split('-');
  return `${dia}/${mes}`;
}

/** Monta a data local a partir dos componentes (não via `new Date(iso)`) pra não
 * sofrer o deslocamento de fuso que faria o dia da semana bater errado. */
function diaDaSemana(dataIso: string): string {
  const [ano, mes, dia] = dataIso.split('-').map(Number);
  return DIAS_SEMANA[new Date(ano, mes - 1, dia).getDay()];
}

interface Props {
  serie: PontoSerieDiaria[];
}

export function FaturamentoCustoChart({ serie }: Props) {
  const [selecionado, setSelecionado] = useState<PontoSerieDiaria | null>(serie[serie.length - 1] ?? null);
  // Normaliza pelo maior entre custo e faturamento do dia (não só faturamento) —
  // em dias sem entrega o faturamento é 0, mas o custo de mão de obra continua
  // existindo, então a barra precisa refletir isso mesmo sem "lucro" em cima.
  const maxValor = Math.max(1, ...serie.flatMap((p) => [p.custo, p.faturamento]));

  return (
    <View className="gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Ionicons name="bar-chart-outline" size={16} color="#0f172a" />
          <Text className="text-sm font-semibold text-slate-900">Faturamento × custo</Text>
        </View>
        <Text className="text-xs text-slate-400">últimos {serie.length} dias</Text>
      </View>

      {selecionado ? (
        <View className="gap-1.5 rounded-xl bg-slate-50 px-3 py-2.5">
          <Text className="text-sm font-bold text-slate-900">
            {formatarDiaMes(selecionado.data)} · {diaDaSemana(selecionado.data)}
          </Text>
          <View className="flex-row gap-4">
            <Text className="text-sm font-semibold text-sky-500">Custo {formatarMoeda(selecionado.custo)}</Text>
            <Text className="text-sm font-semibold text-blue-900">
              Lucro {formatarMoeda(Math.max(0, selecionado.faturamento - selecionado.custo))}
            </Text>
          </View>
          <Text className="text-xs text-slate-500">Faturamento {formatarMoeda(selecionado.faturamento)}</Text>
        </View>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row items-end gap-2 px-1" style={{ height: ALTURA_MAX + 28 }}>
          {serie.map((ponto) => {
            const alturaCusto = Math.max(3, (ponto.custo / maxValor) * ALTURA_MAX);
            const lucro = Math.max(0, ponto.faturamento - ponto.custo);
            const alturaLucro = (lucro / maxValor) * ALTURA_MAX;
            const ativo = selecionado?.data === ponto.data;

            return (
              <Pressable
                key={ponto.data}
                onPress={() => setSelecionado(ponto)}
                className="items-center gap-1.5"
                style={{ opacity: !selecionado || ativo ? 1 : 0.45 }}
              >
                <View className="items-center justify-end" style={{ height: ALTURA_MAX, width: LARGURA_BARRA }}>
                  {alturaLucro > 0 ? (
                    <>
                      <View className="rounded-t-sm bg-blue-900" style={{ width: LARGURA_BARRA, height: alturaLucro }} />
                      <View style={{ height: GAP_VISUAL }} />
                    </>
                  ) : null}
                  <View className="rounded-t-sm bg-sky-300" style={{ width: LARGURA_BARRA, height: alturaCusto }} />
                </View>
                <Text className={`text-[10px] font-medium ${ativo ? 'text-slate-900' : 'text-slate-500'}`}>
                  {formatarDiaMes(ponto.data)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View className="flex-row items-center gap-4">
        <View className="flex-row items-center gap-1.5">
          <View className="h-2.5 w-2.5 rounded-sm bg-sky-300" />
          <Text className="text-xs text-slate-500">custo</Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View className="h-2.5 w-2.5 rounded-sm bg-blue-900" />
          <Text className="text-xs text-slate-500">lucro</Text>
        </View>
      </View>
    </View>
  );
}
