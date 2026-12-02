import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { IoniconName } from '../../../../shared/icon';
import { useAnimatedNumber } from '../../../../shared/useAnimatedNumber';

interface CorFamilia {
  fg: string;
  border: string;
  bg: string;
  line: string;
}

interface Props {
  icon: IoniconName;
  label: string;
  cor: CorFamilia;
  valorNumerico: number;
  formatar: (valor: number) => string;
  variacaoPct: number | null;
  variacaoSufixo?: string;
  /** true quando "subir" é ruim (ex: custo) — inverte a cor da variação. */
  invertido?: boolean;
  serieValores: number[];
  resetKey?: unknown;
}

function Sparkline({ valores, cor }: { valores: number[]; cor: string }) {
  if (valores.length < 2) return <View style={{ height: 18 }} />;
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const amplitude = max - min || 1;
  const largura = 60;
  const altura = 18;
  const pontos = valores.map((v, i) => {
    const x = (i / (valores.length - 1)) * (largura - 2) + 1;
    const y = altura - 2 - ((v - min) / amplitude) * (altura - 4);
    return { x, y };
  });
  const d = pontos.reduce((acc, p, i) => `${acc}${i === 0 ? 'M' : 'L'} ${p.x} ${p.y} `, '');

  return (
    <Svg width="100%" height={altura} viewBox={`0 0 ${largura} ${altura}`} preserveAspectRatio="none">
      <Path d={d} stroke={cor} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function TonalKpiBlock({ icon, label, cor, valorNumerico, formatar, variacaoPct, variacaoSufixo, invertido, serieValores, resetKey }: Props) {
  const valorAnimado = useAnimatedNumber(valorNumerico, resetKey);
  const positivo = variacaoPct !== null && (invertido ? variacaoPct < 0 : variacaoPct >= 0);

  return (
    <View className="flex-1 gap-1.5 rounded-[13px] border px-3 py-2.5" style={{ borderColor: cor.border, backgroundColor: cor.bg }}>
      <View className="flex-row items-center gap-1.5">
        <Ionicons name={icon} size={13} color={cor.fg} />
        <Text className="text-[10.5px] font-semibold tracking-wide" style={{ color: cor.fg }} numberOfLines={1}>
          {label.toUpperCase()}
        </Text>
      </View>
      <Text className="text-[17px] font-semibold leading-tight text-slate-900">{formatar(valorAnimado)}</Text>
      <Sparkline valores={serieValores} cor={cor.line} />
      {variacaoPct !== null ? (
        <Text className={`text-[10.5px] font-semibold ${positivo ? 'text-emerald-700' : 'text-red-700'}`}>
          {positivo ? '▲' : '▼'} {Math.abs(variacaoPct).toFixed(1)}
          {variacaoSufixo ?? '%'}
        </Text>
      ) : null}
    </View>
  );
}
