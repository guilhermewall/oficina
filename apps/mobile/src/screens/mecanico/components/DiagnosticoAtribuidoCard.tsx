import { formatPlacaExibicao, type OSDiagnosticoAtribuidoResumo } from '@oficina/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { useDefinirDiagnosticoMutation } from '../../../services/api/ordensServicoApi';

interface Props {
  diagnostico: OSDiagnosticoAtribuidoResumo;
}

export function DiagnosticoAtribuidoCard({ diagnostico }: Props) {
  const [comentario, setComentario] = useState(diagnostico.comentario ?? '');
  const definirDiagnostico = useDefinirDiagnosticoMutation(diagnostico.ordemServicoId);

  return (
    <View className="gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-base font-bold text-slate-900">{formatPlacaExibicao(diagnostico.veiculo.placa)}</Text>
        <Text className="text-xs text-slate-400">OS #{diagnostico.ordemServicoNumero}</Text>
      </View>
      <Text className="text-sm text-slate-600">
        {[diagnostico.veiculo.marca, diagnostico.veiculo.modelo].filter(Boolean).join(' ')} · {diagnostico.cliente.nome}
      </Text>
      <TextInput
        className="min-h-20 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base leading-6 text-slate-900"
        multiline
        textAlignVertical="top"
        placeholder="Descreva o que encontrou no diagnóstico"
        placeholderTextColor="#94a3b8"
        value={comentario}
        onChangeText={setComentario}
      />
      <Pressable
        onPress={() => definirDiagnostico.mutate({ comentario })}
        disabled={definirDiagnostico.isPending || !comentario.trim()}
        className="items-center rounded-xl bg-slate-900 py-3 active:bg-slate-800 disabled:opacity-40"
      >
        {definirDiagnostico.isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text className="text-sm font-semibold text-white">Enviar diagnóstico</Text>
        )}
      </Pressable>
    </View>
  );
}
