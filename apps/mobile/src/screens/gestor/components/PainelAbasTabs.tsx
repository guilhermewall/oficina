import { Pressable, ScrollView, Text } from 'react-native';

export type PainelAba = 'visao-geral' | 'patio' | 'financeiro' | 'produtividade';

interface Props {
  selecionada: PainelAba;
  onSelecionar: (aba: PainelAba) => void;
  contagemPatio: number;
}

const OPCOES: Array<{ chave: PainelAba; label: string }> = [
  { chave: 'visao-geral', label: 'Visão geral' },
  { chave: 'patio', label: 'Pátio' },
  { chave: 'financeiro', label: 'Financeiro' },
  { chave: 'produtividade', label: 'Produtiv.' },
];

function Badge({ total, ativo }: { total: number; ativo: boolean }) {
  if (total === 0) return null;
  return (
    <Text className={`text-xs font-semibold ${ativo ? 'text-red-300' : 'text-red-700'}`}>{total > 9 ? '9+' : total}</Text>
  );
}

export function PainelAbasTabs({ selecionada, onSelecionar, contagemPatio }: Props) {
  const contagemPorAba: Partial<Record<PainelAba, number>> = { patio: contagemPatio };

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
      {OPCOES.map((opcao) => {
        const ativo = selecionada === opcao.chave;
        return (
          <Pressable
            key={opcao.chave}
            onPress={() => onSelecionar(opcao.chave)}
            className={`flex-row items-center gap-1.5 rounded-full px-3.5 py-1.5 ${ativo ? 'bg-slate-900' : 'bg-slate-100'}`}
          >
            <Text className={`text-xs font-semibold ${ativo ? 'text-white' : 'text-slate-600'}`} numberOfLines={1}>
              {opcao.label}
            </Text>
            <Badge total={contagemPorAba[opcao.chave] ?? 0} ativo={ativo} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
