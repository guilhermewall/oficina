import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ORDEM_SERVICO_STATUSES,
  ORDEM_SERVICO_STATUS_LABELS,
  PROXIMOS_STATUS_POSSIVEIS,
  type OrdemServicoStatus,
  formatPlacaExibicao,
} from '@oficina/shared';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import type { KanbanStackParamList } from '../../navigation/types';
import { useMensagensNaoLidasQuery } from '../../services/api/osMensagensApi';
import {
  useAlterarStatusMutation,
  useCriarOSServicoMutation,
  useOrdemServicoQuery,
  useSolicitarPecaMutation,
} from '../../services/api/ordensServicoApi';
import { SolicitarPecaSheet } from '../pecas/components/SolicitarPecaSheet';
import { AprovacaoClienteSection } from './components/AprovacaoClienteSection';
import { AuditoriaFinanceiraSection } from './components/AuditoriaFinanceiraSection';
import { ChecklistEntradaSection } from './components/ChecklistEntradaSection';
import { DiagnosticoSection } from './components/DiagnosticoSection';
import { ServicoOSRow } from './components/ServicoOSRow';

type Props = NativeStackScreenProps<KanbanStackParamList, 'OSDetalhe'>;

const IDX_EM_DIAGNOSTICO = ORDEM_SERVICO_STATUSES.indexOf('EM_DIAGNOSTICO');
const IDX_ORCAMENTO = ORDEM_SERVICO_STATUSES.indexOf('ORCAMENTO');
const IDX_AGUARDANDO_APROVACAO = ORDEM_SERVICO_STATUSES.indexOf('AGUARDANDO_APROVACAO');

function SectionTitle({ icon, texto }: { icon: keyof typeof Ionicons.glyphMap; texto: string }) {
  return (
    <View className="flex-row items-center gap-2">
      <Ionicons name={icon} size={16} color="#0f172a" />
      <Text className="text-sm font-semibold text-slate-900">{texto}</Text>
    </View>
  );
}

export function OSDetalheScreen({ route, navigation }: Props) {
  const { ordemServicoId } = route.params;
  const os = useOrdemServicoQuery(ordemServicoId);
  const mensagensNaoLidas = useMensagensNaoLidasQuery(ordemServicoId);
  const criarServico = useCriarOSServicoMutation(ordemServicoId);
  const alterarStatus = useAlterarStatusMutation(ordemServicoId);
  const solicitarPeca = useSolicitarPecaMutation(ordemServicoId);

  const [descricao, setDescricao] = useState('');
  const [tempoPrevistoMinutos, setTempoPrevistoMinutos] = useState('');
  const [valorCobrado, setValorCobrado] = useState('');
  const [pecaSheetAberta, setPecaSheetAberta] = useState(false);

  if (os.isLoading || !os.data) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-slate-200">
        <ActivityIndicator color="#0f172a" />
      </SafeAreaView>
    );
  }

  const proximosStatusPossiveis = PROXIMOS_STATUS_POSSIVEIS[os.data.status];
  const idxAtual = ORDEM_SERVICO_STATUSES.indexOf(os.data.status);

  // Cada bloco só aparece na(s) etapa(s) em que faz sentido pro Gestor decidir
  // algo — evita misturar "diagnóstico" com "assinatura de aprovação" e
  // "orçamento" numa etapa que ainda nem tem serviço cadastrado.
  const diagnosticoEditavel = idxAtual <= IDX_EM_DIAGNOSTICO;
  const mostrarServicosEPecas = idxAtual >= IDX_ORCAMENTO;
  const mostrarOrcamentoRapido = idxAtual === IDX_ORCAMENTO || idxAtual === IDX_AGUARDANDO_APROVACAO;
  const mostrarAprovacaoCliente = idxAtual >= IDX_ORCAMENTO && idxAtual <= IDX_AGUARDANDO_APROVACAO;
  const aprovacaoJaPassou = idxAtual > IDX_AGUARDANDO_APROVACAO;
  const assinaturaColetada = os.data.midias.some((m) => m.tipo === 'ASSINATURA_APROVACAO');

  async function handleAvancarStatus(status: OrdemServicoStatus) {
    try {
      await alterarStatus.mutateAsync({ status });
      Toast.show({ type: 'success', text1: `OS movida para ${ORDEM_SERVICO_STATUS_LABELS[status]}` });
    } catch (e) {
      const mensagem = isAxiosError(e) ? (e.response?.data as { message?: string })?.message : undefined;
      Toast.show({ type: 'error', text1: mensagem ?? 'Não foi possível mudar o status' });
    }
  }

  async function handleAdicionarServico() {
    if (!descricao.trim() || !tempoPrevistoMinutos || !valorCobrado) {
      Toast.show({ type: 'info', text1: 'Preencha descrição, tempo e valor' });
      return;
    }

    try {
      await criarServico.mutateAsync({
        descricao,
        tempoPrevistoMinutos: Number(tempoPrevistoMinutos),
        valorCobrado: Number(valorCobrado),
      });
      setDescricao('');
      setTempoPrevistoMinutos('');
      setValorCobrado('');
    } catch (e) {
      const mensagem = isAxiosError(e) ? (e.response?.data as { message?: string })?.message : undefined;
      Toast.show({ type: 'error', text1: mensagem ?? 'Não foi possível adicionar o serviço' });
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-200">
      <View
        className="flex-row items-center gap-3 bg-white px-4 py-3"
        style={{ shadowColor: '#0f172a', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}
      >
        <Pressable onPress={() => navigation.goBack()} hitSlop={8} className="p-1">
          <Ionicons name="arrow-back" size={22} color="#0f172a" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-lg font-bold text-slate-900">
            {formatPlacaExibicao(os.data.veiculo.placa)} · OS #{os.data.numero}
          </Text>
          <Text className="text-sm text-slate-500">
            {[os.data.veiculo.marca, os.data.veiculo.modelo].filter(Boolean).join(' ')} · {os.data.cliente.nome}
          </Text>
        </View>
        <Pressable onPress={() => navigation.navigate('OSAuditoria', { ordemServicoId })} hitSlop={8} className="p-1">
          <Ionicons name="time-outline" size={22} color="#0f172a" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
        <View className="gap-6 px-6 py-6">
          <View className="gap-3 rounded-xl bg-white px-4 py-3">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Ionicons name="flag-outline" size={16} color="#64748b" />
                <Text className="text-sm text-slate-500">Status atual</Text>
              </View>
              <Text className="text-sm font-semibold text-slate-900">
                {ORDEM_SERVICO_STATUS_LABELS[os.data.status]}
              </Text>
            </View>
            {proximosStatusPossiveis.length > 0 ? (
              <View className="gap-2">
                {proximosStatusPossiveis.map((status) => (
                  <Pressable
                    key={status}
                    onPress={() => handleAvancarStatus(status)}
                    disabled={alterarStatus.isPending}
                    className="items-center rounded-lg bg-slate-900 py-2.5 active:bg-slate-800 disabled:opacity-40"
                  >
                    {alterarStatus.isPending ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text className="text-sm font-semibold text-white">
                        Avançar para: {ORDEM_SERVICO_STATUS_LABELS[status]}
                      </Text>
                    )}
                  </Pressable>
                ))}
              </View>
            ) : (
              <Text className="text-center text-sm font-medium text-emerald-700">OS entregue — fluxo concluído</Text>
            )}
          </View>

          <AuditoriaFinanceiraSection ordemServicoId={ordemServicoId} />

          {os.data.reclamacaoCliente ? (
            <View className="gap-1.5 rounded-xl bg-white px-4 py-3">
              <SectionTitle icon="chatbubble-outline" texto="Reclamação do cliente" />
              <Text className="text-sm text-slate-700">{os.data.reclamacaoCliente}</Text>
            </View>
          ) : null}

          <ChecklistEntradaSection os={os.data} />

          {diagnosticoEditavel ? (
            <DiagnosticoSection ordemServicoId={ordemServicoId} diagnostico={os.data.diagnostico} />
          ) : os.data.diagnostico ? (
            <View className="gap-1 rounded-xl bg-white px-4 py-3">
              <SectionTitle icon="search-outline" texto="Diagnóstico" />
              <Text className="text-sm text-slate-600">
                {os.data.diagnostico.mecanicoNome}
                {os.data.diagnostico.comentario ? ` · ${os.data.diagnostico.comentario}` : ''}
              </Text>
            </View>
          ) : null}

          {mostrarServicosEPecas ? (
            <View className="gap-3">
              <SectionTitle icon="construct-outline" texto="Serviços" />
              {os.data.servicos.length === 0 ? (
                <Text className="text-sm text-slate-400">Nenhum serviço adicionado ainda</Text>
              ) : (
                os.data.servicos.map((servico) => (
                  <ServicoOSRow key={servico.id} ordemServicoId={ordemServicoId} servico={servico} />
                ))
              )}
            </View>
          ) : null}

          {mostrarAprovacaoCliente ? (
            <AprovacaoClienteSection ordemServicoId={ordemServicoId} assinaturaColetada={assinaturaColetada} />
          ) : aprovacaoJaPassou && assinaturaColetada ? (
            <View className="flex-row items-center gap-2 rounded-xl bg-white px-4 py-3">
              <Ionicons name="checkmark-circle" size={16} color="#16a34a" />
              <Text className="text-sm text-slate-600">Orçamento aprovado pelo cliente</Text>
            </View>
          ) : null}

          {mostrarServicosEPecas ? (
            <View className="gap-3 rounded-xl bg-white px-4 py-4">
              <SectionTitle icon="cube-outline" texto="Peças" />
              <Text className="text-sm text-slate-500">
                Acompanhe cotação, compra e aplicação na tela "Peças e compras" — aqui só solicita.
              </Text>
              <Pressable
                onPress={() => setPecaSheetAberta(true)}
                className="items-center rounded-lg bg-slate-100 py-2.5 active:bg-slate-200"
              >
                <Text className="text-sm font-semibold text-slate-900">Solicitar peça</Text>
              </Pressable>
            </View>
          ) : null}

          {mostrarOrcamentoRapido ? (
            <View className="gap-3 rounded-xl bg-white px-4 py-4">
              <SectionTitle icon="pricetag-outline" texto="Orçamento rápido — novo serviço" />
              <TextInput
                className="rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
                placeholder="Descrição do serviço"
                placeholderTextColor="#94a3b8"
                value={descricao}
                onChangeText={setDescricao}
              />
              <View className="flex-row gap-2">
                <TextInput
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
                  placeholder="Tempo previsto (min)"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  value={tempoPrevistoMinutos}
                  onChangeText={setTempoPrevistoMinutos}
                />
                <TextInput
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
                  placeholder="Valor cobrado (R$)"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  value={valorCobrado}
                  onChangeText={setValorCobrado}
                />
              </View>
              <Pressable
                onPress={handleAdicionarServico}
                disabled={criarServico.isPending}
                className="items-center rounded-xl bg-slate-900 py-3.5 active:bg-slate-800 disabled:opacity-40"
              >
                {criarServico.isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-base font-semibold text-white">Adicionar serviço</Text>
                )}
              </Pressable>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <Pressable
        onPress={() => navigation.navigate('ChatOS', { ordemServicoId })}
        hitSlop={8}
        className="absolute bottom-6 right-6 h-14 w-14 items-center justify-center rounded-full bg-slate-900 active:bg-slate-800"
        style={{ shadowColor: '#0f172a', shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 6 }}
      >
        <Ionicons name="chatbubble-ellipses-outline" size={24} color="white" />
        {mensagensNaoLidas.data && mensagensNaoLidas.data.total > 0 ? (
          <View className="absolute -right-1 -top-1 h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1">
            <Text className="text-[11px] font-bold text-white">
              {mensagensNaoLidas.data.total > 9 ? '9+' : mensagensNaoLidas.data.total}
            </Text>
          </View>
        ) : null}
      </Pressable>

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
            onError: (e) => {
              const mensagem = isAxiosError(e) ? (e.response?.data as { message?: string })?.message : undefined;
              Toast.show({ type: 'error', text1: mensagem ?? 'Não foi possível solicitar a peça' });
            },
          });
        }}
      />
      {/* Instância própria: presentation:'modal' abre um container nativo separado do
          Toast montado no App root, então sem isso os toasts ficariam escondidos atrás dele. */}
      <Toast />
    </SafeAreaView>
  );
}
