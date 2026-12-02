import { View } from 'react-native';

interface Props {
  horasPrevistas: number;
  horasReais: number;
  pausado?: boolean;
}

/**
 * Nunca ultrapassa 100% de largura — o estouro é comunicado por cor (azul +
 * vermelho dividindo a barra) e pelo texto ao lado, não por overflow.
 */
export function BarraPrevistoRealizado({ horasPrevistas, horasReais, pausado = false }: Props) {
  const estourou = horasPrevistas > 0 && horasReais > horasPrevistas;

  if (pausado) {
    const pct = horasPrevistas > 0 ? Math.min(100, (horasReais / horasPrevistas) * 100) : 0;
    return (
      <View className="h-1.5 flex-row overflow-hidden rounded-full bg-amber-100">
        <View style={{ width: `${pct}%` }} className="h-full bg-amber-500" />
      </View>
    );
  }

  if (estourou) {
    const pctPrevisto = (horasPrevistas / horasReais) * 100;
    return (
      <View className="h-1.5 flex-row overflow-hidden rounded-full bg-slate-100">
        <View style={{ width: `${pctPrevisto}%` }} className="h-full bg-blue-600" />
        <View style={{ width: `${100 - pctPrevisto}%` }} className="h-full bg-red-600" />
      </View>
    );
  }

  const pct = horasPrevistas > 0 ? Math.min(100, (horasReais / horasPrevistas) * 100) : 0;
  return (
    <View className="h-1.5 flex-row overflow-hidden rounded-full bg-slate-100">
      <View style={{ width: `${pct}%` }} className="h-full bg-blue-600" />
    </View>
  );
}
