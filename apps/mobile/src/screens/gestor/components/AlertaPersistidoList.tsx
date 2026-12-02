import { Ionicons } from '@expo/vector-icons';
import type { AlertaResumo, AlertaTipo } from '@oficina/shared';
import { Pressable, Text, View } from 'react-native';
import type { IoniconName } from '../../../shared/icon';
import { tempoRelativo } from '../../../shared/tempo';

const CONFIG_POR_TIPO: Record<AlertaTipo, { icon: IoniconName; cor: string }> = {
  ENTRADA_VEICULO: { icon: 'car-sport-outline', cor: '#0f172a' },
  ENTREGA: { icon: 'checkmark-done-outline', cor: '#16a34a' },
  VEICULO_PARADO: { icon: 'alert-circle-outline', cor: '#dc2626' },
};

interface Props {
  alertas: AlertaResumo[];
  onAbrir: (alerta: AlertaResumo) => void;
}

export function AlertaPersistidoList({ alertas, onAbrir }: Props) {
  if (alertas.length === 0) return null;

  return (
    <View className="gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4">
      <View className="flex-row items-center gap-2">
        <Ionicons name="notifications-outline" size={16} color="#0f172a" />
        <Text className="text-sm font-semibold text-slate-900">Novidades</Text>
      </View>
      {alertas.map((alerta) => {
        const config = CONFIG_POR_TIPO[alerta.tipo];
        return (
          <Pressable
            key={alerta.id}
            onPress={() => onAbrir(alerta)}
            className="flex-row items-center gap-2.5 active:opacity-60"
          >
            <Ionicons name={config.icon} size={16} color={config.cor} />
            <Text className="flex-1 text-sm text-slate-700">{alerta.mensagem}</Text>
            <Text className="text-xs text-slate-400">{tempoRelativo(alerta.criadoEm)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
