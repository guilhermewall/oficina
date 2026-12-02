import { Ionicons } from '@expo/vector-icons';
import { FOTO_ENTRADA_SLOTS, formatPlacaExibicao } from '@oficina/shared';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import type { EntradaStackParamList } from '../../navigation/types';
import { useConfirmarOrdemServicoMutation, useOrdemServicoQuery } from '../../services/api/ordensServicoApi';
import { BarraAcoesEntrada } from './components/BarraAcoesEntrada';
import { PassosEntrada } from './components/PassosEntrada';
import { SecaoEntrada } from './components/SecaoEntrada';

type Props = NativeStackScreenProps<EntradaStackParamList, 'RevisaoEntrada'>;

function ResumoLinha({ label, valor, ausente }: { label: string; valor: string; ausente?: boolean }) {
  return (
    <View className="flex-row items-center justify-between border-b border-slate-100 py-2 last:border-b-0">
      <Text className="text-sm text-slate-500">{label}</Text>
      <Text className={`text-sm font-medium ${ausente ? 'text-amber-600' : 'text-slate-900'}`}>{valor}</Text>
    </View>
  );
}

function ItemChecklist({ ok, texto }: { ok: boolean; texto: string }) {
  return (
    <View className="flex-row items-center gap-2.5">
      <Ionicons
        name={ok ? 'checkmark-circle' : 'alert-circle-outline'}
        size={18}
        color={ok ? '#16a34a' : '#d97706'}
      />
      <Text className={`flex-1 text-sm ${ok ? 'text-slate-700' : 'text-amber-700'}`}>{texto}</Text>
    </View>
  );
}

export function RevisaoEntradaScreen({ route, navigation }: Props) {
  const { ordemServicoId } = route.params;
  const os = useOrdemServicoQuery(ordemServicoId);
  const confirmar = useConfirmarOrdemServicoMutation(ordemServicoId);
  const [erro, setErro] = useState<string | null>(null);

  if (os.isLoading || !os.data) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-slate-100" edges={['top', 'left', 'right']}>
        <ActivityIndicator color="#0f172a" />
      </SafeAreaView>
    );
  }

  const fotos = new Set(os.data.midias.filter((m) => m.tipo === 'FOTO_ENTRADA').map((m) => m.slot)).size;
  const temVideo = os.data.midias.some((m) => m.tipo === 'VIDEO_ENTRADA');
  const temAssinatura = os.data.midias.some((m) => m.tipo === 'ASSINATURA_ENTRADA');
  const temAudio = os.data.midias.some((m) => m.tipo === 'AUDIO_RECLAMACAO');
  const avariasMarcadas = os.data.avarias.filter((a) => a.marcada).length;
  const fotosCompletas = fotos === FOTO_ENTRADA_SLOTS.length;

  const pendencias = [!fotosCompletas, !temAssinatura].filter(Boolean).length;

  async function handleCriarOS() {
    setErro(null);
    try {
      await confirmar.mutateAsync();
      Toast.show({ type: 'success', text1: `OS #${os.data!.numero} criada` });
      navigation.reset({ index: 0, routes: [{ name: 'EntradaVeiculo' }] });
    } catch (e) {
      const mensagem = isAxiosError(e) ? (e.response?.data as { message?: string })?.message : undefined;
      setErro(mensagem ?? 'Não foi possível criar a OS');
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-100" edges={['top', 'left', 'right']}>
      <View
        className="gap-4 bg-white px-6 pb-4 pt-4"
        style={{ shadowColor: '#0f172a', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 2 }, elevation: 3 }}
      >
        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-slate-900">
            <Ionicons name="checkmark-done-outline" size={20} color="white" />
          </View>
          <View className="flex-1">
            <Text className="text-2xl font-bold text-slate-900">Revisão</Text>
            <Text className="text-sm text-slate-500">Confira antes de abrir a OS</Text>
          </View>
        </View>

        <PassosEntrada atual={3} />
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ padding: 16, gap: 12 }}>
        <SecaoEntrada
          icone={pendencias === 0 ? 'shield-checkmark-outline' : 'warning-outline'}
          titulo={pendencias === 0 ? 'Tudo pronto' : `${pendencias} ponto${pendencias > 1 ? 's' : ''} em aberto`}
          descricao={pendencias === 0 ? 'A entrada está completa' : 'Dá pra criar assim mesmo, mas vale conferir'}
          estado={pendencias === 0 ? 'ok' : 'atencao'}
        >
          <View className="gap-2.5">
            <ItemChecklist ok={fotosCompletas} texto={`Fotos do veículo — ${fotos} de ${FOTO_ENTRADA_SLOTS.length}`} />
            <ItemChecklist ok={temAssinatura} texto={temAssinatura ? 'Cliente assinou a vistoria' : 'Falta a assinatura do cliente'} />
            <ItemChecklist ok={temVideo} texto={temVideo ? 'Vídeo 360° gravado' : 'Sem vídeo 360° (opcional)'} />
          </View>
        </SecaoEntrada>

        <SecaoEntrada icone="car-sport-outline" titulo="Veículo e cliente">
          <View>
            <ResumoLinha label="Placa" valor={formatPlacaExibicao(os.data.veiculo.placa)} />
            <ResumoLinha label="Veículo" valor={[os.data.veiculo.marca, os.data.veiculo.modelo].filter(Boolean).join(' ') || '—'} />
            <ResumoLinha label="Cliente" valor={os.data.cliente.nome} />
            <ResumoLinha label="KM de entrada" valor={os.data.kmEntrada ? String(os.data.kmEntrada) : '—'} ausente={!os.data.kmEntrada} />
            <ResumoLinha label="Combustível" valor={os.data.combustivelEntrada ?? '—'} ausente={!os.data.combustivelEntrada} />
          </View>
        </SecaoEntrada>

        <SecaoEntrada
          icone="chatbubble-ellipses-outline"
          titulo="Reclamação do cliente"
          selo={temAudio ? 'Com áudio' : undefined}
          estado="ok"
        >
          <Text className="text-sm leading-6 text-slate-700">{os.data.reclamacaoCliente ?? '—'}</Text>
        </SecaoEntrada>

        <SecaoEntrada
          icone="alert-circle-outline"
          titulo="Avarias registradas"
          selo={avariasMarcadas > 0 ? String(avariasMarcadas) : 'Nenhuma'}
          estado={avariasMarcadas > 0 ? 'ok' : 'pendente'}
        >
          {avariasMarcadas > 0 ? (
            <View className="gap-1.5">
              {os.data.avarias
                .filter((a) => a.marcada)
                .map((avaria) => (
                  <View key={avaria.id} className="flex-row items-center gap-2">
                    <Ionicons name="ellipse" size={6} color="#94a3b8" />
                    <Text className="flex-1 text-sm text-slate-700">{avaria.descricao}</Text>
                    {avaria.midias.length > 0 ? (
                      <Text className="text-xs text-slate-400">{avaria.midias.length} foto{avaria.midias.length > 1 ? 's' : ''}</Text>
                    ) : null}
                  </View>
                ))}
            </View>
          ) : (
            <Text className="text-sm text-slate-400">Nenhuma avaria marcada na vistoria</Text>
          )}
        </SecaoEntrada>

        {erro ? (
          <View className="flex-row items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <Ionicons name="close-circle" size={18} color="#dc2626" />
            <Text className="flex-1 text-sm text-red-700">{erro}</Text>
          </View>
        ) : null}
      </ScrollView>

      <BarraAcoesEntrada
        rotuloAvancar="Criar OS"
        onAvancar={handleCriarOS}
        onVoltar={() => navigation.goBack()}
        carregando={confirmar.isPending}
      />
    </SafeAreaView>
  );
}
