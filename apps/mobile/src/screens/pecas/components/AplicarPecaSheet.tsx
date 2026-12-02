import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput } from 'react-native';
import { BottomSheetModal } from '../../../components/BottomSheetModal';

interface Props {
  visivel: boolean;
  onFechar: () => void;
  onConfirmar: (precoVendaUnitario: number) => void;
  carregando: boolean;
}

export function AplicarPecaSheet({ visivel, onFechar, onConfirmar, carregando }: Props) {
  const [preco, setPreco] = useState('');

  return (
    <BottomSheetModal visivel={visivel} onFechar={onFechar}>
      <Text className="text-lg font-semibold text-slate-900">Aplicar peça</Text>
      <Text className="text-sm text-slate-500">Qual o valor de venda dessa peça ao cliente?</Text>
      <TextInput
        className="rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
        placeholder="Valor de venda (R$)"
        placeholderTextColor="#94a3b8"
        keyboardType="numeric"
        value={preco}
        onChangeText={setPreco}
      />
      <Pressable
        onPress={() => preco && onConfirmar(Number(preco))}
        disabled={carregando || !preco}
        className="items-center rounded-xl bg-slate-900 py-3.5 active:bg-slate-800 disabled:opacity-40"
      >
        {carregando ? <ActivityIndicator color="#fff" /> : <Text className="text-base font-semibold text-white">Confirmar aplicação</Text>}
      </Pressable>
    </BottomSheetModal>
  );
}
