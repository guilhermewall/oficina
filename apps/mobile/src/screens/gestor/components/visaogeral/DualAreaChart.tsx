import type { PontoSerieDiaria } from '@oficina/shared';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { formatarMoeda } from '../../../../shared/moeda';

const LARGURA = 320;
const ALTURA = 118;
const PADDING_VERTICAL = 8;

interface Ponto {
  x: number;
  y: number;
}

function construirPontos(valores: number[], maxValor: number): Ponto[] {
  const n = valores.length;
  if (n === 0) return [];
  return valores.map((v, i) => ({
    x: n === 1 ? LARGURA / 2 : (i / (n - 1)) * LARGURA,
    y: ALTURA - PADDING_VERTICAL - (v / maxValor) * (ALTURA - PADDING_VERTICAL * 2),
  }));
}

/** Catmull-Rom → Bézier cúbica (tensão ~0.5) — curva suave, nunca polilinha reta. */
function caminhoSuave(pontos: Ponto[]): string {
  if (pontos.length === 0) return '';
  if (pontos.length === 1) return `M ${pontos[0].x} ${pontos[0].y}`;

  let d = `M ${pontos[0].x} ${pontos[0].y}`;
  for (let i = 0; i < pontos.length - 1; i++) {
    const p0 = pontos[i - 1] ?? pontos[i];
    const p1 = pontos[i];
    const p2 = pontos[i + 1];
    const p3 = pontos[i + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function caminhoArea(pontos: Ponto[]): string {
  if (pontos.length === 0) return '';
  const linha = caminhoSuave(pontos);
  const primeiro = pontos[0];
  const ultimo = pontos[pontos.length - 1];
  return `${linha} L ${ultimo.x} ${ALTURA} L ${primeiro.x} ${ALTURA} Z`;
}

function formatarDiaMes(dataIso: string): string {
  const [, mes, dia] = dataIso.split('-');
  return `${dia}/${mes}`;
}

interface Props {
  serie: PontoSerieDiaria[];
  mostrarFaturamento: boolean;
  mostrarCusto: boolean;
}

export function DualAreaChart({ serie, mostrarFaturamento, mostrarCusto }: Props) {
  if (serie.length === 0) return null;

  const maxValor = Math.max(1, ...serie.flatMap((p) => [p.faturamento, p.custo]));
  const pontosFaturamento = construirPontos(serie.map((p) => p.faturamento), maxValor);
  const pontosCusto = construirPontos(serie.map((p) => p.custo), maxValor);

  const ultimoIndice = serie.length - 1;
  const ultimo = serie[ultimoIndice];
  const lucroUltimo = ultimo.faturamento - ultimo.custo;
  const xUltimo = pontosFaturamento[ultimoIndice]?.x ?? LARGURA;
  const yFaturamentoUltimo = pontosFaturamento[ultimoIndice]?.y ?? 0;
  const yCustoUltimo = pontosCusto[ultimoIndice]?.y ?? 0;
  const pctPillEsquerda = (xUltimo / LARGURA) * 100;
  const pctPillTopo = (Math.min(yFaturamentoUltimo, yCustoUltimo) / ALTURA) * 100;

  return (
    <View>
      <View style={{ height: ALTURA }}>
        <Svg width="100%" height={ALTURA} viewBox={`0 0 ${LARGURA} ${ALTURA}`} preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="areaFaturamento" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#3B82F6" stopOpacity={0.46} />
              <Stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
            </LinearGradient>
            <LinearGradient id="areaCusto" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#F97316" stopOpacity={0.3} />
              <Stop offset="100%" stopColor="#F97316" stopOpacity={0} />
            </LinearGradient>
          </Defs>

          {mostrarFaturamento ? (
            <>
              <Path d={caminhoArea(pontosFaturamento)} fill="url(#areaFaturamento)" />
              <Path d={caminhoSuave(pontosFaturamento)} stroke="#60A5FA" strokeWidth={2.6} fill="none" strokeLinecap="round" />
              <Circle cx={xUltimo} cy={yFaturamentoUltimo} r={4.6} fill="#0F1115" stroke="#60A5FA" strokeWidth={3} />
            </>
          ) : null}

          {mostrarCusto ? (
            <>
              <Path d={caminhoArea(pontosCusto)} fill="url(#areaCusto)" />
              <Path
                d={caminhoSuave(pontosCusto)}
                stroke="#FB923C"
                strokeWidth={2.2}
                fill="none"
                strokeLinecap="round"
                strokeDasharray="5 4"
              />
              <Circle cx={xUltimo} cy={yCustoUltimo} r={4} fill="#0F1115" stroke="#FB923C" strokeWidth={2.6} />
            </>
          ) : null}

          {mostrarFaturamento && mostrarCusto ? (
            <Path
              d={`M ${xUltimo} ${yFaturamentoUltimo} L ${xUltimo} ${yCustoUltimo}`}
              stroke="#FAFAFA"
              strokeOpacity={0.4}
              strokeWidth={1}
              strokeDasharray="2 3"
            />
          ) : null}
        </Svg>

        {mostrarFaturamento && mostrarCusto ? (
          <View
            style={{ position: 'absolute', left: `${pctPillEsquerda}%`, top: `${pctPillTopo}%`, transform: [{ translateX: -34 }] }}
            className="rounded-lg bg-white px-2 py-1"
          >
            <Text className="text-[10.5px] font-semibold text-slate-900">
              {lucroUltimo >= 0 ? 'lucro ' : 'prejuízo '}
              {formatarMoeda(Math.abs(lucroUltimo))}
            </Text>
          </View>
        ) : null}
      </View>

      <View className="mt-0.5 flex-row justify-between">
        <Text className="text-[10.5px] text-white/50">{formatarDiaMes(serie[0].data)}</Text>
        <Text className="text-[10.5px] text-white/50">{serie.length > 2 ? formatarDiaMes(serie[Math.floor(ultimoIndice / 2)].data) : ''}</Text>
        <Text className="text-[10.5px] text-white">hoje</Text>
      </View>
    </View>
  );
}
