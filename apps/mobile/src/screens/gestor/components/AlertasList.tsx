import { Ionicons } from '@expo/vector-icons';
import type { AlertaPainel, TipoAlertaPainel } from '@oficina/shared';
import { Pressable, Text, View } from 'react-native';
import { formatarMoeda } from '../../../shared/moeda';
import type { IoniconName } from '../../../shared/icon';

const CONFIG_POR_TIPO: Record<TipoAlertaPainel, { icon: IoniconName; cor: string }> = {
  aprovacao_pendente: { icon: 'time-outline', cor: '#dc2626' },
  execucao_atrasada: { icon: 'warning-outline', cor: '#ca8a04' },
  peca_nao_faturada: { icon: 'cube-outline', cor: '#dc2626' },
  margem_abaixo_meta: { icon: 'trending-down-outline', cor: '#dc2626' },
};

interface Props {
  alertas: AlertaPainel[];
  onAbrirAlerta: (tipo: TipoAlertaPainel) => void;
  onVerTodos: () => void;
}

export function AlertasList({ alertas, onAbrirAlerta, onVerTodos }: Props) {
  if (alertas.length === 0) return null;

  return (
    <View className="gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Ionicons name="sparkles-outline" size={16} color="#0f172a" />
          <Text className="text-sm font-semibold text-slate-900">Alertas inteligentes</Text>
        </View>
        <Pressable onPress={onVerTodos} hitSlop={8}>
          <Text className="text-sm font-medium text-blue-700">Ver todos</Text>
        </Pressable>
      </View>
      {alertas.map((alerta) => {
        const config = CONFIG_POR_TIPO[alerta.tipo];
        return (
          <Pressable
            key={alerta.tipo}
            onPress={() => onAbrirAlerta(alerta.tipo)}
            className="flex-row items-center gap-2.5 active:opacity-60"
          >
            <Ionicons name={config.icon} size={16} color={config.cor} />
            <Text className="flex-1 text-sm text-slate-700">
              {alerta.quantidade} {alerta.titulo}
            </Text>
            {alerta.impactoValor ? (
              <Text className="text-xs font-semibold text-slate-500">Impacto {formatarMoeda(alerta.impactoValor)}</Text>
            ) : null}
            <Ionicons name="chevron-forward" size={16} color="#94a3b8" />
          </Pressable>
        );
      })}
    </View>
  );
}
