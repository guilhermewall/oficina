import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useAnimatedNumber } from '../../../shared/useAnimatedNumber';
import type { IoniconName } from '../../../shared/icon';

interface Props {
  icon: IoniconName;
  label: string;
  valorNumerico: number;
  formatar: (valor: number) => string;
  variacaoPct: number | null;
  /** true quando "subir" é ruim (ex: custo) — inverte a cor/seta. */
  invertido?: boolean;
  /** Explica contra o que a variação está sendo comparada — mostrado no toque e segure. */
  explicacao: string;
  /** Muda quando o contexto muda de verdade (ex: período) — só aí reinicia do zero. */
  resetKey?: unknown;
}

export function KpiTile({ icon, label, valorNumerico, formatar, variacaoPct, invertido, explicacao, resetKey }: Props) {
  const [pressionado, setPressionado] = useState(false);
  const [tooltipAberto, setTooltipAberto] = useState(false);
  const valorAnimado = useAnimatedNumber(valorNumerico, resetKey);
  const positivo = variacaoPct !== null && (invertido ? variacaoPct < 0 : variacaoPct >= 0);

  return (
    <>
      <Pressable
        onPressIn={() => setPressionado(true)}
        onPressOut={() => setPressionado(false)}
        onLongPress={() => setTooltipAberto(true)}
        delayLongPress={350}
        className={`flex-1 gap-1 rounded-xl border bg-white px-3.5 py-3 ${pressionado ? 'border-slate-900' : 'border-slate-200'}`}
      >
        <View className="flex-row items-center gap-1.5">
          <Ionicons name={icon} size={13} color="#64748b" />
          <Text className="text-xs font-medium text-slate-500">{label}</Text>
        </View>
        <Text className="text-lg font-bold text-slate-900">{formatar(valorAnimado)}</Text>
        {variacaoPct !== null ? (
          <Text className={`text-xs font-medium ${positivo ? 'text-emerald-600' : 'text-red-600'}`}>
            {positivo ? '▲' : '▼'} {Math.abs(variacaoPct).toFixed(1)}%
          </Text>
        ) : null}
      </Pressable>

      <Modal visible={tooltipAberto} animationType="fade" transparent onRequestClose={() => setTooltipAberto(false)}>
        <Pressable className="flex-1 items-center justify-center bg-black/40 px-8" onPress={() => setTooltipAberto(false)}>
          <View className="gap-2 rounded-2xl bg-white px-5 py-4">
            <View className="flex-row items-center gap-2">
              <Ionicons name={icon} size={16} color="#0f172a" />
              <Text className="text-base font-bold text-slate-900">{label}</Text>
            </View>
            <Text className="text-sm leading-5 text-slate-600">{explicacao}</Text>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
