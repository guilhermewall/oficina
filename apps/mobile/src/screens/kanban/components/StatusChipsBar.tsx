import type { OrdemServicoStatus } from '@oficina/shared';
import { ORDEM_SERVICO_STATUSES, ORDEM_SERVICO_STATUS_LABELS } from '@oficina/shared';
import { Pressable, ScrollView, Text, View } from 'react-native';

interface Props {
  selecionado: OrdemServicoStatus;
  onSelecionar: (status: OrdemServicoStatus) => void;
  contagens: Partial<Record<OrdemServicoStatus, number>>;
}

export function StatusChipsBar({ selecionado, onSelecionar, contagens }: Props) {
  return (
    <View className="gap-1.5">
      <Text className="px-6 text-xs text-slate-400">◀ arraste para ver as {ORDEM_SERVICO_STATUSES.length} etapas</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-6">
        {ORDEM_SERVICO_STATUSES.map((status) => {
          const ativo = status === selecionado;
          return (
            <Pressable
              key={status}
              onPress={() => onSelecionar(status)}
              className={`flex-row items-center gap-1.5 rounded-full border px-4 py-2.5 ${
                ativo ? 'border-slate-900 bg-slate-900' : 'border-slate-200 bg-white'
              }`}
            >
              <Text className={`text-base font-medium ${ativo ? 'text-white' : 'text-slate-700'}`}>
                {ORDEM_SERVICO_STATUS_LABELS[status]}
              </Text>
              <Text className={`text-sm ${ativo ? 'text-slate-300' : 'text-slate-400'}`}>
                {contagens[status] ?? 0}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
