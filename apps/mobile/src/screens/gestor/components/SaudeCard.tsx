import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useAnimatedNumber } from '../../../shared/useAnimatedNumber';

const TAMANHO = 80;
const ESPESSURA = 8;
const RAIO = (TAMANHO - ESPESSURA) / 2;
const CENTRO = TAMANHO / 2;
const CIRCUNFERENCIA = 2 * Math.PI * RAIO;

function corPorScore(score: number): string {
  if (score >= 80) return '#16a34a';
  if (score >= 60) return '#0284c7';
  if (score >= 40) return '#ca8a04';
  return '#dc2626';
}

interface Props {
  score: number;
  label: string;
  variacao: number;
  /** Muda quando o contexto muda de verdade (ex: período) — só aí reinicia do zero. */
  resetKey?: unknown;
  /** Nasce como resumo por regras — mesma caixa visual de quando virar IA de verdade. */
  resumo: string;
}

export function SaudeCard({ score, label, variacao, resetKey, resumo }: Props) {
  const scoreAnimado = useAnimatedNumber(score, resetKey);
  const cor = corPorScore(score);
  const positivo = variacao >= 0;

  const progresso = Math.min(100, Math.max(0, scoreAnimado)) / 100;
  const strokeDashoffset = CIRCUNFERENCIA * (1 - progresso);

  return (
    <View className="gap-3.5 rounded-2xl border border-slate-200 bg-white px-4 py-4">
      <View className="flex-row items-center gap-4">
        <View style={{ width: TAMANHO, height: TAMANHO }}>
          <Svg width={TAMANHO} height={TAMANHO}>
            <Circle cx={CENTRO} cy={CENTRO} r={RAIO} stroke="#e2e8f0" strokeWidth={ESPESSURA} fill="none" />
            <Circle
              cx={CENTRO}
              cy={CENTRO}
              r={RAIO}
              stroke={cor}
              strokeWidth={ESPESSURA}
              fill="none"
              strokeDasharray={`${CIRCUNFERENCIA} ${CIRCUNFERENCIA}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              rotation={-90}
              origin={`${CENTRO}, ${CENTRO}`}
            />
          </Svg>
          <View
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            className="items-center justify-center"
          >
            <Text className="text-2xl font-bold" style={{ color: cor }}>
              {Math.round(scoreAnimado)}
            </Text>
          </View>
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-xs font-medium text-slate-500">Saúde da oficina</Text>
          <Text className="text-lg font-bold text-slate-900">{label}</Text>
          <Text className={`text-xs font-medium ${positivo ? 'text-emerald-600' : 'text-red-600'}`}>
            {positivo ? '▲' : '▼'} {Math.abs(Math.round(variacao))} pts vs. período anterior
          </Text>
        </View>
      </View>

      {resumo ? (
        <View className="gap-1.5 rounded-xl border border-violet-100 bg-violet-50 px-4 py-3.5">
          <View className="flex-row items-center gap-1.5">
            <Ionicons name="sparkles-outline" size={14} color="#7c3aed" />
            <Text className="text-xs font-semibold text-violet-700">Resumo</Text>
          </View>
          <Text className="text-sm leading-5 text-violet-900">{resumo}</Text>
        </View>
      ) : null}
    </View>
  );
}
