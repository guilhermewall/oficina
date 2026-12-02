import type { PecasCompraFluxo } from '@oficina/shared';
import { Text, View } from 'react-native';

interface Segmento {
  label: string;
  valor: number;
  cor: string;
}

interface Props {
  contagem: PecasCompraFluxo['contagemPorStatus'];
}

export function FluxoStatsBar({ contagem }: Props) {
  const segmentos: Segmento[] = [
    { label: 'Solicit.', valor: contagem.solicitada, cor: '#94a3b8' },
    { label: 'Cotada', valor: contagem.cotada, cor: '#0284c7' },
    { label: 'Comprada', valor: contagem.comprada, cor: '#7c3aed' },
    { label: 'Recebida', valor: contagem.recebida, cor: '#16a34a' },
    { label: 'Aplicada', valor: contagem.aplicadaCobrada, cor: '#0f766e' },
    { label: 'Não cobr.', valor: contagem.aplicadaNaoCobrada, cor: '#dc2626' },
  ];
  const total = segmentos.reduce((soma, s) => soma + s.valor, 0) || 1;

  return (
    <View className="gap-2.5 rounded-2xl bg-slate-50 p-3.5">
      <Text className="text-sm font-semibold text-slate-700">Fluxo de hoje</Text>
      <View className="flex-row">
        {segmentos.map((s) => (
          <View key={s.label} className="flex-1 items-center gap-0.5">
            <Text className="text-xl font-bold" style={{ color: s.cor }}>
              {s.valor}
            </Text>
            <Text className="text-[11px] text-slate-500">{s.label}</Text>
          </View>
        ))}
      </View>
      <View className="h-1.5 flex-row overflow-hidden rounded-full bg-slate-200">
        {segmentos.map((s) => (
          <View key={s.label} style={{ flex: s.valor || 0.0001, backgroundColor: s.cor }} />
        ))}
      </View>
    </View>
  );
}
