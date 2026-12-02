import { Ionicons } from '@expo/vector-icons';
import type { OSDiagnosticoResumo } from '@oficina/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useDefinirDiagnosticoMutation } from '../../../services/api/ordensServicoApi';
import { AtribuirMecanicoSheet } from './AtribuirMecanicoSheet';

interface Props {
  ordemServicoId: string;
  diagnostico: OSDiagnosticoResumo | null;
}

export function DiagnosticoSection({ ordemServicoId, diagnostico }: Props) {
  const [sheetAberta, setSheetAberta] = useState(false);
  const definirDiagnostico = useDefinirDiagnosticoMutation(ordemServicoId);

  return (
    <View className="gap-3 rounded-xl bg-white px-4 py-4">
      <View className="flex-row items-center gap-2">
        <Ionicons name="search-outline" size={16} color="#0f172a" />
        <Text className="text-sm font-semibold text-slate-900">Diagnóstico</Text>
      </View>

      {diagnostico ? (
        <>
          <Text className="text-sm text-slate-600">
            Mecânico: <Text className="font-semibold text-slate-900">{diagnostico.mecanicoNome}</Text>
          </Text>
          {diagnostico.comentario ? (
            <Text className="text-sm text-slate-700">{diagnostico.comentario}</Text>
          ) : (
            <Text className="text-sm text-amber-600">Aguardando parecer do mecânico</Text>
          )}
        </>
      ) : (
        <Text className="text-sm text-slate-400">Nenhum mecânico atribuído ainda</Text>
      )}

      <Pressable
        onPress={() => setSheetAberta(true)}
        disabled={definirDiagnostico.isPending}
        className="items-center rounded-lg bg-slate-100 py-2.5 active:bg-slate-200 disabled:opacity-50"
      >
        {definirDiagnostico.isPending ? (
          <ActivityIndicator color="#0f172a" />
        ) : (
          <Text className="text-sm font-semibold text-slate-900">{diagnostico ? 'Reatribuir mecânico' : 'Atribuir mecânico'}</Text>
        )}
      </Pressable>

      <AtribuirMecanicoSheet
        visivel={sheetAberta}
        onFechar={() => setSheetAberta(false)}
        onSelecionar={(usuarioId) => {
          definirDiagnostico.mutate({ mecanicoId: usuarioId }, { onSuccess: () => setSheetAberta(false) });
        }}
      />
    </View>
  );
}
