import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { formatPlacaExibicao, type OSServicoAtribuidoResumo } from '@oficina/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Toast from 'react-native-toast-message';
import type { MecanicoStackParamList } from '../../../navigation/types';
import { useMensagensNaoLidasQuery } from '../../../services/api/osMensagensApi';
import { useSolicitarPecaMutation } from '../../../services/api/ordensServicoApi';
import {
  useFinalizarApontamentoMutation,
  useIniciarApontamentoMutation,
  usePausarApontamentoMutation,
  useRetomarApontamentoMutation,
} from '../../../services/api/osServicosApi';
import { tempoRelativo } from '../../../shared/tempo';
import { useElapsedTime } from '../../../shared/useElapsedTime';
import { SolicitarPecaSheet } from '../../pecas/components/SolicitarPecaSheet';
import { MotivoPausaSheet } from './MotivoPausaSheet';

interface Props {
  servico: OSServicoAtribuidoResumo;
}

export function ServicoAtribuidoCard({ servico }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<MecanicoStackParamList>>();
  const mensagensNaoLidas = useMensagensNaoLidasQuery(servico.ordemServico.id);
  const [motivoSheetAberta, setMotivoSheetAberta] = useState(false);
  const [pecaSheetAberta, setPecaSheetAberta] = useState(false);
  const iniciar = useIniciarApontamentoMutation();
  const pausar = usePausarApontamentoMutation();
  const retomar = useRetomarApontamentoMutation();
  const finalizar = useFinalizarApontamentoMutation();
  const solicitarPeca = useSolicitarPecaMutation(servico.ordemServico.id);

  const emAndamento = servico.apontamentoAberto?.tipo === 'PRODUTIVO';
  const pausado = servico.apontamentoAberto?.tipo === 'PARADO';
  const decorrido = useElapsedTime(emAndamento ? (servico.apontamentoAberto?.iniciadoEm ?? null) : null);

  const carregando = iniciar.isPending || pausar.isPending || retomar.isPending || finalizar.isPending;

  return (
    <View className="gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-lg font-bold text-slate-900">{formatPlacaExibicao(servico.ordemServico.veiculo.placa)}</Text>
        <Text className="text-sm text-slate-400">OS #{servico.ordemServico.numero}</Text>
      </View>
      <Text className="text-sm text-slate-600">
        {servico.descricao} · {servico.ordemServico.cliente.nome}
      </Text>

      <View className="flex-row gap-4">
        <Pressable onPress={() => setPecaSheetAberta(true)} hitSlop={8} className="self-start">
          <Text className="text-sm font-medium text-slate-500">+ Solicitar peça</Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('ChatOS', { ordemServicoId: servico.ordemServico.id })}
          hitSlop={8}
          className="flex-row items-center gap-1 self-start"
        >
          <Ionicons name="chatbubble-outline" size={14} color="#64748b" />
          <Text className="text-sm font-medium text-slate-500">Chat</Text>
          {mensagensNaoLidas.data && mensagensNaoLidas.data.total > 0 ? (
            <View className="h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1">
              <Text className="text-[10px] font-bold text-white">
                {mensagensNaoLidas.data.total > 9 ? '9+' : mensagensNaoLidas.data.total}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {pausado ? (
        <View className="rounded-xl bg-amber-50 px-4 py-3">
          <Text className="text-sm font-medium text-amber-800">
            Parado {tempoRelativo(servico.apontamentoAberto!.iniciadoEm)} · {servico.apontamentoAberto!.motivoPausaNome}
          </Text>
        </View>
      ) : null}

      {emAndamento ? (
        <View className="flex-row items-center gap-2 rounded-xl bg-blue-50 px-4 py-3">
          <Ionicons name="time-outline" size={16} color="#1d4ed8" />
          <Text className="text-sm font-medium text-blue-800">Rodando há {decorrido}</Text>
        </View>
      ) : null}

      {servico.status === 'CONCLUIDO' ? (
        <View className="items-center rounded-xl bg-slate-50 py-3">
          <Text className="text-sm font-medium text-slate-500">Concluído</Text>
        </View>
      ) : (
        <View className="flex-row gap-2">
          {servico.status === 'PENDENTE' ? (
            <Pressable
              onPress={() => iniciar.mutate({ osServicoId: servico.id })}
              disabled={carregando}
              className="flex-1 items-center rounded-xl bg-slate-900 py-3 active:bg-slate-800 disabled:opacity-50"
            >
              {carregando ? <ActivityIndicator color="#fff" /> : <Text className="text-sm font-semibold text-white">Iniciar</Text>}
            </Pressable>
          ) : null}

          {emAndamento ? (
            <>
              <Pressable
                onPress={() => setMotivoSheetAberta(true)}
                disabled={carregando}
                className="flex-1 items-center rounded-xl border border-slate-200 py-3 active:bg-slate-50 disabled:opacity-50"
              >
                <Text className="text-sm font-semibold text-slate-900">Pausar</Text>
              </Pressable>
              <Pressable
                onPress={() => finalizar.mutate({ osServicoId: servico.id })}
                disabled={carregando}
                className="flex-1 items-center rounded-xl bg-slate-900 py-3 active:bg-slate-800 disabled:opacity-50"
              >
                <Text className="text-sm font-semibold text-white">Finalizar</Text>
              </Pressable>
            </>
          ) : null}

          {pausado ? (
            <Pressable
              onPress={() => retomar.mutate({ osServicoId: servico.id })}
              disabled={carregando}
              className="flex-1 items-center rounded-xl bg-slate-900 py-3 active:bg-slate-800 disabled:opacity-50"
            >
              {carregando ? <ActivityIndicator color="#fff" /> : <Text className="text-sm font-semibold text-white">Retomar</Text>}
            </Pressable>
          ) : null}
        </View>
      )}

      <MotivoPausaSheet
        visivel={motivoSheetAberta}
        onFechar={() => setMotivoSheetAberta(false)}
        onSelecionar={(motivoPausaId) => {
          pausar.mutate({ osServicoId: servico.id, dto: { motivoPausaId } });
          setMotivoSheetAberta(false);
        }}
      />

      <SolicitarPecaSheet
        visivel={pecaSheetAberta}
        carregando={solicitarPeca.isPending}
        onFechar={() => setPecaSheetAberta(false)}
        onConfirmar={(input) => {
          solicitarPeca.mutate(input, {
            onSuccess: () => {
              setPecaSheetAberta(false);
              Toast.show({ type: 'success', text1: 'Peça solicitada' });
            },
          });
        }}
      />
    </View>
  );
}
