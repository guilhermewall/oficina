import type { ProdutividadeEquipeItem } from '@oficina/shared';
import { Text, View } from 'react-native';
import { formatarMoeda } from '../../../../shared/moeda';

interface Props {
  item: ProdutividadeEquipeItem;
}

function corPorEficiencia(pct: number): { texto: string; badgeBg: string; badgeTexto: string; barra: string } {
  if (pct >= 100) return { texto: 'text-slate-900', badgeBg: 'bg-green-50', badgeTexto: 'text-green-700', barra: 'bg-green-600' };
  if (pct >= 85) return { texto: 'text-slate-900', badgeBg: 'bg-amber-50', badgeTexto: 'text-amber-800', barra: 'bg-amber-500' };
  return { texto: 'text-slate-900', badgeBg: 'bg-red-50', badgeTexto: 'text-red-700', barra: 'bg-red-600' };
}

export function EquipeCard({ item }: Props) {
  const cor = corPorEficiencia(item.eficienciaPct);
  const abaixoDaMeta = item.eficienciaPct < 100;

  return (
    <View className={`rounded-[13px] border p-3.5 ${abaixoDaMeta && item.eficienciaPct < 85 ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'}`}>
      <View className="flex-row items-center gap-2.5">
        <View className="h-8 w-8 items-center justify-center rounded-full bg-slate-200">
          <Text className="text-[11.5px] font-semibold text-slate-700">{item.iniciais}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-[13.5px] font-semibold text-slate-900">{item.nome}</Text>
          <Text className="mt-0.5 text-[11.5px] text-slate-500">
            {item.horasVendidas.toFixed(0)}h vendidas · {item.horasApontadas.toFixed(0)}h apontadas
          </Text>
        </View>
        <View className={`rounded-full px-2 py-0.5 ${cor.badgeBg}`}>
          <Text className={`text-xs font-semibold ${cor.badgeTexto}`}>{item.eficienciaPct.toFixed(0)}%</Text>
        </View>
      </View>

      <View className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <View className={`h-full rounded-full ${cor.barra}`} style={{ width: `${Math.min(100, item.eficienciaPct)}%` }} />
      </View>

      {item.diagnostico ? (
        <Text className="mt-2 text-[11.5px] leading-4 text-amber-800">{item.diagnostico}</Text>
      ) : (
        <Text className="mt-2 text-[11.5px] text-slate-500">
          Lucro gerado <Text className="font-semibold text-slate-900">{formatarMoeda(item.lucroGerado)}</Text>
        </Text>
      )}
    </View>
  );
}
