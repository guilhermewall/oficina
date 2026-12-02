import { Ionicons } from '@expo/vector-icons';
import type { PeriodoPainel } from '@oficina/shared';
import { Pressable, Text, View } from 'react-native';

interface Props {
  selecionado: PeriodoPainel;
  onSelecionar: (periodo: PeriodoPainel) => void;
  /** Ex: "10/08–16/08" quando já existe um período customizado aplicado. */
  rotuloPersonalizado: string | null;
  onLimparPersonalizado: () => void;
}

const OPCOES: Array<{ chave: Exclude<PeriodoPainel, 'periodo'>; label: string }> = [
  { chave: 'hoje', label: 'Hoje' },
  { chave: 'semana', label: 'Semana' },
  { chave: 'mes', label: 'Mês' },
];

export function PeriodoTabs({ selecionado, onSelecionar, rotuloPersonalizado, onLimparPersonalizado }: Props) {
  const rangeAtivo = selecionado === 'periodo' && rotuloPersonalizado;

  return (
    <View className="flex-row gap-1.5">
      {OPCOES.map((opcao) => {
        const ativo = selecionado === opcao.chave;
        return (
          <Pressable
            key={opcao.chave}
            onPress={() => onSelecionar(opcao.chave)}
            style={{ flex: 1 }}
            className={`items-center rounded-full py-2 ${ativo ? 'bg-slate-900' : 'bg-slate-100'}`}
          >
            <Text className={`text-sm font-semibold ${ativo ? 'text-white' : 'text-slate-600'}`}>{opcao.label}</Text>
          </Pressable>
        );
      })}

      {rangeAtivo ? (
        <Pressable
          onPress={onLimparPersonalizado}
          style={{ flex: 1.6 }}
          className="flex-row items-center justify-center gap-1 rounded-full bg-slate-900 px-1 py-2"
        >
          <Text className="text-xs font-semibold text-white" numberOfLines={1}>
            {rotuloPersonalizado}
          </Text>
          <Ionicons name="close-circle" size={15} color="white" />
        </Pressable>
      ) : (
        <Pressable
          onPress={() => onSelecionar('periodo')}
          style={{ flex: 1 }}
          className="items-center rounded-full bg-slate-100 py-2"
        >
          <Text className="text-sm font-semibold text-slate-600">Período</Text>
        </Pressable>
      )}
    </View>
  );
}
