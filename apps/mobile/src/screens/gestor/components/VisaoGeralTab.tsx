import type { PainelResumo, PeriodoPainel } from '@oficina/shared';
import { ScrollView, View } from 'react-native';
import { formatarMoeda } from '../../../shared/moeda';
import { HeroCard } from './visaogeral/HeroCard';
import { InsightIACard } from './visaogeral/InsightIACard';
import { PrecisaDeVoceCard } from './visaogeral/PrecisaDeVoceCard';
import { TonalKpiBlock } from './visaogeral/TonalKpiBlock';

const COR_RECEITA = { fg: '#1D4ED8', line: '#2563EB', border: '#BFDBFE', bg: '#EFF6FF' };
const COR_CUSTO = { fg: '#C2410C', line: '#EA580C', border: '#FED7AA', bg: '#FFF7ED' };
const COR_POSITIVO = { fg: '#15803D', line: '#16A34A', border: '#BBF7D0', bg: '#F0FDF4' };

interface Props {
  painel: PainelResumo;
  periodo: PeriodoPainel;
  onSelecionarPeriodo: (periodo: PeriodoPainel) => void;
  rotuloPersonalizado: string | null;
  onLimparPersonalizado: () => void;
  onAbrirOS: (ordemServicoId: string) => void;
  resetKeyAnimacao: unknown;
}

export function VisaoGeralTab({
  painel,
  periodo,
  onSelecionarPeriodo,
  rotuloPersonalizado,
  onLimparPersonalizado,
  onAbrirOS,
  resetKeyAnimacao,
}: Props) {
  const serieFaturamento = painel.serieDiaria.map((p) => p.faturamento);
  const serieCusto = painel.serieDiaria.map((p) => p.custo);
  const serieMargem = painel.serieDiaria.map((p) => (p.faturamento > 0 ? ((p.faturamento - p.custo) / p.faturamento) * 100 : 0));

  return (
    <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 20 }} className="flex-1">
      <HeroCard
        periodo={periodo}
        onSelecionarPeriodo={onSelecionarPeriodo}
        rotuloPersonalizado={rotuloPersonalizado}
        onLimparPersonalizado={onLimparPersonalizado}
        lucroBruto={painel.lucroBruto}
        serieDiaria={painel.serieDiaria}
        metaFaturamentoMensal={painel.metaFaturamentoMensal}
        faturamentoValor={painel.faturamento.valor}
        resetKey={resetKeyAnimacao}
      />

      <View className="flex-row gap-2.5 px-5">
        <TonalKpiBlock
          icon="cash-outline"
          label="Fatura"
          cor={COR_RECEITA}
          valorNumerico={painel.faturamento.valor}
          formatar={formatarMoeda}
          variacaoPct={painel.faturamento.variacaoPct}
          serieValores={serieFaturamento}
          resetKey={resetKeyAnimacao}
        />
        <TonalKpiBlock
          icon="wallet-outline"
          label="Custo"
          cor={COR_CUSTO}
          valorNumerico={painel.custo.valor}
          formatar={formatarMoeda}
          variacaoPct={painel.custo.variacaoPct}
          invertido
          serieValores={serieCusto}
          resetKey={resetKeyAnimacao}
        />
        <TonalKpiBlock
          icon="pie-chart-outline"
          label="Margem"
          cor={COR_POSITIVO}
          valorNumerico={painel.margemBrutaPct.valor}
          formatar={(v) => `${v.toFixed(1)}%`}
          variacaoPct={painel.margemBrutaPct.variacaoPct}
          variacaoSufixo=" p.p."
          serieValores={serieMargem}
          resetKey={resetKeyAnimacao}
        />
      </View>

      <View className="gap-3.5 px-5">
        <PrecisaDeVoceCard itens={painel.osPrecisamDeVoce} onAbrir={onAbrirOS} />
        <InsightIACard titulo="O que trava a meta" texto={painel.resumoIA} />
      </View>
    </ScrollView>
  );
}
