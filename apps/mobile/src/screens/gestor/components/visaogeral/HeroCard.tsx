import type { KpiComVariacao, PeriodoPainel, PontoSerieDiaria } from '@oficina/shared';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAnimatedNumber } from '../../../../shared/useAnimatedNumber';
import { formatarMoeda } from '../../../../shared/moeda';
import { DualAreaChart } from './DualAreaChart';
import { PeriodoTabsHero } from './PeriodoTabsHero';

interface Props {
  periodo: PeriodoPainel;
  onSelecionarPeriodo: (periodo: PeriodoPainel) => void;
  rotuloPersonalizado: string | null;
  onLimparPersonalizado: () => void;
  lucroBruto: KpiComVariacao;
  serieDiaria: PontoSerieDiaria[];
  metaFaturamentoMensal: number;
  faturamentoValor: number;
  resetKey?: unknown;
}

const CHIPS = [
  { chave: 'faturamento', label: 'Faturamento', cor: '#60A5FA' },
  { chave: 'custo', label: 'Custo', cor: '#FB923C' },
] as const;

export function HeroCard({
  periodo,
  onSelecionarPeriodo,
  rotuloPersonalizado,
  onLimparPersonalizado,
  lucroBruto,
  serieDiaria,
  metaFaturamentoMensal,
  faturamentoValor,
  resetKey,
}: Props) {
  const [seriesVisiveis, setSeriesVisiveis] = useState<Record<'faturamento' | 'custo', boolean>>({
    faturamento: true,
    custo: true,
  });
  const lucroAnimado = useAnimatedNumber(lucroBruto.valor, resetKey);
  const positivo = lucroBruto.variacaoPct === null || lucroBruto.variacaoPct >= 0;

  const temMeta = metaFaturamentoMensal > 0;
  const progressoPct = temMeta ? Math.min(100, (faturamentoValor / metaFaturamentoMensal) * 100) : 0;
  const faltam = temMeta ? Math.max(0, metaFaturamentoMensal - faturamentoValor) : 0;

  function alternarSerie(chave: 'faturamento' | 'custo') {
    setSeriesVisiveis((atual) => ({ ...atual, [chave]: !atual[chave] }));
  }

  return (
    <View className="gap-4 rounded-b-3xl bg-[#0F1115] px-5 py-4">
      <PeriodoTabsHero
        selecionado={periodo}
        onSelecionar={onSelecionarPeriodo}
        rotuloPersonalizado={rotuloPersonalizado}
        onLimparPersonalizado={onLimparPersonalizado}
      />

      <View className="flex-row items-end justify-between">
        <View className="gap-1.5">
          <Text className="text-[11px] font-semibold tracking-wide text-white/50">LUCRO DO PERÍODO</Text>
          <Text className="text-[38px] font-semibold leading-none tracking-tight text-white">{formatarMoeda(lucroAnimado)}</Text>
        </View>
        {lucroBruto.variacaoPct !== null ? (
          <View className={`rounded-full px-2.5 py-1 ${positivo ? 'bg-emerald-500/20' : 'bg-red-500/20'}`}>
            <Text className={`text-xs font-semibold ${positivo ? 'text-emerald-300' : 'text-red-300'}`}>
              {positivo ? '▲' : '▼'} {Math.abs(lucroBruto.variacaoPct).toFixed(1)}%
            </Text>
          </View>
        ) : null}
      </View>

      <View className="flex-row gap-1.5">
        {CHIPS.map((chip) => {
          const ativo = seriesVisiveis[chip.chave];
          return (
            <Pressable
              key={chip.chave}
              onPress={() => alternarSerie(chip.chave)}
              className="flex-row items-center gap-1.5 rounded-full px-2.5 py-1"
              style={{
                backgroundColor: ativo ? `${chip.cor}33` : 'rgba(255,255,255,0.07)',
                borderWidth: 1,
                borderColor: ativo ? `${chip.cor}73` : 'rgba(255,255,255,0.14)',
              }}
            >
              <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ativo ? chip.cor : '#8A8A94' }} />
              <Text className="text-[11px] font-semibold" style={{ color: ativo ? '#EFF6FF' : '#8A8A94' }}>
                {chip.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <DualAreaChart serie={serieDiaria} mostrarFaturamento={seriesVisiveis.faturamento} mostrarCusto={seriesVisiveis.custo} />

      {temMeta ? (
        <View className="gap-2 border-t border-white/10 pt-3.5">
          <View className="flex-row items-baseline justify-between">
            <Text className="text-xs font-medium text-white/60">
              Meta {formatarMoeda(metaFaturamentoMensal)} · faltam <Text className="text-white">{formatarMoeda(faltam)}</Text>
            </Text>
            <Text className="text-xs font-semibold text-white">{progressoPct.toFixed(0)}%</Text>
          </View>
          <View className="h-[7px] overflow-hidden rounded-full bg-white/10">
            <View className="h-full rounded-full bg-emerald-500" style={{ width: `${progressoPct}%` }} />
          </View>
        </View>
      ) : null}
    </View>
  );
}
