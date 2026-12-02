import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { BottomSheetModal } from '../../../components/BottomSheetModal';

interface Props {
  visivel: boolean;
  onFechar: () => void;
  onConfirmar: (input: { descricaoAvulsa: string; codigoReferencia?: string; quantidade?: number }) => void;
  carregando: boolean;
}

export function SolicitarPecaSheet({ visivel, onFechar, onConfirmar, carregando }: Props) {
  const [descricao, setDescricao] = useState('');
  const [codigoReferencia, setCodigoReferencia] = useState('');
  const [quantidade, setQuantidade] = useState('1');

  function handleConfirmar() {
    if (!descricao.trim()) return;
    onConfirmar({
      descricaoAvulsa: descricao,
      codigoReferencia: codigoReferencia || undefined,
      quantidade: quantidade ? Number(quantidade) : 1,
    });
    setDescricao('');
    setCodigoReferencia('');
    setQuantidade('1');
  }

  return (
    <BottomSheetModal visivel={visivel} onFechar={onFechar}>
      <Text className="text-lg font-semibold text-slate-900">Solicitar peça</Text>
      <TextInput
        className="rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
        placeholder="Descrição da peça"
        placeholderTextColor="#94a3b8"
        value={descricao}
        onChangeText={setDescricao}
      />
      <View className="flex-row gap-2">
        <TextInput
          className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
          placeholder="Código/referência (opcional)"
          placeholderTextColor="#94a3b8"
          value={codigoReferencia}
          onChangeText={setCodigoReferencia}
        />
        <TextInput
          className="w-24 rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
          placeholder="Qtd"
          placeholderTextColor="#94a3b8"
          keyboardType="numeric"
          value={quantidade}
          onChangeText={setQuantidade}
        />
      </View>
      <Pressable
        onPress={handleConfirmar}
        disabled={carregando || !descricao.trim()}
        className="items-center rounded-xl bg-slate-900 py-3.5 active:bg-slate-800 disabled:opacity-40"
      >
        {carregando ? <ActivityIndicator color="#fff" /> : <Text className="text-base font-semibold text-white">Solicitar</Text>}
      </Pressable>
    </BottomSheetModal>
  );
}
