import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { BottomSheetModal } from '../../../components/BottomSheetModal';

interface Props {
  visivel: boolean;
  onFechar: () => void;
  onConfirmar: (input: { fornecedorNome: string; preco: number; prazoHoras: number }) => void;
  carregando: boolean;
}

export function AdicionarCotacaoSheet({ visivel, onFechar, onConfirmar, carregando }: Props) {
  const [fornecedorNome, setFornecedorNome] = useState('');
  const [preco, setPreco] = useState('');
  const [prazoHoras, setPrazoHoras] = useState('');

  function handleConfirmar() {
    if (!fornecedorNome.trim() || !preco) return;
    onConfirmar({ fornecedorNome, preco: Number(preco), prazoHoras: prazoHoras ? Number(prazoHoras) : 0 });
    setFornecedorNome('');
    setPreco('');
    setPrazoHoras('');
  }

  return (
    <BottomSheetModal visivel={visivel} onFechar={onFechar}>
      <Text className="text-lg font-semibold text-slate-900">Nova cotação</Text>
      <TextInput
        className="rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
        placeholder="Fornecedor"
        placeholderTextColor="#94a3b8"
        value={fornecedorNome}
        onChangeText={setFornecedorNome}
      />
      <View className="flex-row gap-2">
        <TextInput
          className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
          placeholder="Preço (R$)"
          placeholderTextColor="#94a3b8"
          keyboardType="numeric"
          value={preco}
          onChangeText={setPreco}
        />
        <TextInput
          className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
          placeholder="Prazo (horas)"
          placeholderTextColor="#94a3b8"
          keyboardType="numeric"
          value={prazoHoras}
          onChangeText={setPrazoHoras}
        />
      </View>
      <Pressable
        onPress={handleConfirmar}
        disabled={carregando || !fornecedorNome.trim() || !preco}
        className="items-center rounded-xl bg-slate-900 py-3.5 active:bg-slate-800 disabled:opacity-40"
      >
        {carregando ? <ActivityIndicator color="#fff" /> : <Text className="text-base font-semibold text-white">Adicionar cotação</Text>}
      </Pressable>
    </BottomSheetModal>
  );
}
