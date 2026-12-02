import { Ionicons } from '@expo/vector-icons';
import type { PeriodoPainel } from '@oficina/shared';
import { Pressable, Text, View } from 'react-native';

interface Props {
  selecionado: PeriodoPainel;
  onSelecionar: (periodo: PeriodoPainel) => void;
  rotuloPersonalizado: string | null;
  onLimparPersonalizado: () => void;
}

const OPCOES: Array<{ chave: Exclude<PeriodoPainel, 'periodo'>; label: string }> = [
  { chave: 'hoje', label: 'Hoje' },
  { chave: 'semana', label: 'Semana' },
  { chave: 'mes', label: 'Mês' },
];

/** Variante clara-sobre-escuro do PeriodoTabs, pra viver dentro do bloco herói. */
export function PeriodoTabsHero({ selecionado, onSelecionar, rotuloPersonalizado, onLimparPersonalizado }: Props) {
  const rangeAtivo = selecionado === 'periodo' && rotuloPersonalizado;

  return (
    <View className="flex-row gap-[3px] rounded-[9px] bg-white/10 p-[3px]">
      {OPCOES.map((opcao) => {
        const ativo = selecionado === opcao.chave;
        return (
          <Pressable
            key={opcao.chave}
            onPress={() => onSelecionar(opcao.chave)}
            style={{ flex: 1 }}
            className={`items-center rounded-md py-1.5 ${ativo ? 'bg-white' : ''}`}
          >
            <Text className={`text-xs font-semibold ${ativo ? 'text-slate-900' : 'text-white/60'}`}>{opcao.label}</Text>
          </Pressable>
        );
      })}

      {rangeAtivo ? (
        <Pressable
          onPress={onLimparPersonalizado}
          style={{ flex: 1.6 }}
          className="flex-row items-center justify-center gap-1 rounded-md bg-white px-1 py-1.5"
        >
          <Text className="text-[11px] font-semibold text-slate-900" numberOfLines={1}>
            {rotuloPersonalizado}
          </Text>
          <Ionicons name="close-circle" size={13} color="#0f172a" />
        </Pressable>
      ) : (
        <Pressable onPress={() => onSelecionar('periodo')} style={{ flex: 1 }} className="items-center rounded-md py-1.5">
          <Text className="text-xs font-semibold text-white/60">Período</Text>
        </Pressable>
      )}
    </View>
  );
}
