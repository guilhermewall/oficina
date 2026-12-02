import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { PeriodoPainel } from '@oficina/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { PainelStackParamList } from '../../navigation/types';
import { useAlertasNaoLidosQuery, useMarcarAlertaLidoMutation } from '../../services/api/alertasApi';
import { useResolverOcorrenciaMutation } from '../../services/api/auditoriaFinanceiraApi';
import { useFinanceiroResumoQuery, usePainelQuery, usePatioDetalheQuery, useProdutividadeResumoQuery } from '../../services/api/painelApi';
import { useAuthStore } from '../../store/authStore';
import { AcaoNecessariaSheet } from './components/AcaoNecessariaSheet';
import { FinanceiroTab } from './components/FinanceiroTab';
import { PainelAbasTabs, type PainelAba } from './components/PainelAbasTabs';
import { PatioTab } from './components/PatioTab';
import { PeriodoPersonalizadoModal } from './components/PeriodoPersonalizadoModal';
import { ProdutividadeTab } from './components/ProdutividadeTab';
import { VisaoGeralTab } from './components/VisaoGeralTab';

type Props = NativeStackScreenProps<PainelStackParamList, 'Painel'>;

function formatarDataCurta(iso: string): string {
  const data = new Date(iso);
  return `${String(data.getDate()).padStart(2, '0')}/${String(data.getMonth() + 1).padStart(2, '0')}`;
}

function tituloPeriodo(periodo: PeriodoPainel, inicio: string, fim: string): string {
  if (periodo === 'hoje') return `Hoje · ${formatarDataCurta(fim)}`;
  if (periodo === 'semana') return `Semana · até ${formatarDataCurta(fim)}`;
  if (periodo === 'mes') return `Mês · até ${formatarDataCurta(fim)}`;
  return `Período · ${formatarDataCurta(inicio)} a ${formatarDataCurta(fim)}`;
}

export function GestorHomeScreen({ navigation }: Props) {
  const usuario = useAuthStore((state) => state.usuario);
  const [aba, setAba] = useState<PainelAba>('visao-geral');
  const [periodo, setPeriodo] = useState<PeriodoPainel>('mes');
  const [rangePersonalizado, setRangePersonalizado] = useState<{ inicio: Date; fim: Date } | null>(null);
  const [modalPeriodoAberto, setModalPeriodoAberto] = useState(false);
  const [modalAcaoNecessariaAberto, setModalAcaoNecessariaAberto] = useState(false);
  const [ocorrenciaResolvendoId, setOcorrenciaResolvendoId] = useState<string | null>(null);

  const painel = usePainelQuery(periodo, rangePersonalizado?.inicio, rangePersonalizado?.fim);
  const patio = usePatioDetalheQuery();
  const financeiro = useFinanceiroResumoQuery(periodo, rangePersonalizado?.inicio, rangePersonalizado?.fim);
  const produtividade = useProdutividadeResumoQuery(periodo, rangePersonalizado?.inicio, rangePersonalizado?.fim);
  const alertasPersistidos = useAlertasNaoLidosQuery();
  const marcarAlertaLido = useMarcarAlertaLidoMutation();
  const resolverOcorrencia = useResolverOcorrenciaMutation();

  const contagemPatio = patio.data?.aguardando.paradosMais48h.length ?? 0;
  const contagemAcaoNecessaria = (alertasPersistidos.data?.length ?? 0) + (painel.data?.osPrecisamDeVoce.length ?? 0);

  // Chave de reset dos números animados: muda tanto ao trocar de aba (Hoje/
  // Semana/Mês) quanto ao aplicar um novo período customizado — nos dois casos
  // é uma mudança de contexto de verdade, não um refresh automático.
  const resetKeyAnimacao = `${periodo}-${rangePersonalizado?.inicio.getTime() ?? ''}-${rangePersonalizado?.fim.getTime() ?? ''}`;

  function handleSelecionarPeriodo(novoPeriodo: PeriodoPainel) {
    if (novoPeriodo === 'periodo') {
      setModalPeriodoAberto(true);
      return;
    }
    setPeriodo(novoPeriodo);
    setRangePersonalizado(null);
  }

  function handleAbrirOS(ordemServicoId: string) {
    setModalAcaoNecessariaAberto(false);
    navigation.navigate('OSDetalhe', { ordemServicoId });
  }

  function handleAbrirAlertaPersistido(alerta: { id: string; ordemServicoId: string | null }) {
    marcarAlertaLido.mutate(alerta.id);
    if (alerta.ordemServicoId) {
      handleAbrirOS(alerta.ordemServicoId);
    }
  }

  function handleResolverOcorrencia(id: string) {
    setOcorrenciaResolvendoId(id);
    resolverOcorrencia.mutate(id, { onSettled: () => setOcorrenciaResolvendoId(null) });
  }

  function handleVerPatio() {
    setModalAcaoNecessariaAberto(false);
    setAba('patio');
  }

  const rotuloPersonalizado = rangePersonalizado
    ? `${formatarDataCurta(rangePersonalizado.inicio.toISOString())}–${formatarDataCurta(rangePersonalizado.fim.toISOString())}`
    : null;

  return (
    <SafeAreaView className="flex-1 bg-slate-100" edges={['top', 'left', 'right']}>
      <View className="gap-3 bg-white px-6 pb-4 pt-4">
        <View className="flex-row items-center gap-3">
          <View className="flex-1 gap-1">
            <Text className="text-2xl font-bold text-slate-900">Painel</Text>
            <Text className="text-sm text-slate-500">{subtituloPorAba(aba, usuario?.nome, painel.data, patio.data)}</Text>
          </View>
          <Pressable onPress={() => setModalAcaoNecessariaAberto(true)} hitSlop={8} className="p-1">
            <Ionicons name="notifications-outline" size={24} color="#0f172a" />
            {contagemAcaoNecessaria > 0 ? (
              <View className="absolute -right-0.5 -top-0.5 h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1">
                <Text className="text-[10px] font-bold text-white">
                  {contagemAcaoNecessaria > 9 ? '9+' : contagemAcaoNecessaria}
                </Text>
              </View>
            ) : null}
          </Pressable>
        </View>
        <PainelAbasTabs selecionada={aba} onSelecionar={setAba} contagemPatio={contagemPatio} />
      </View>

      {aba === 'visao-geral' && (painel.isLoading || !painel.data) ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#0f172a" />
        </View>
      ) : null}

      {aba === 'visao-geral' && painel.data ? (
        <VisaoGeralTab
          painel={painel.data}
          periodo={periodo}
          onSelecionarPeriodo={handleSelecionarPeriodo}
          rotuloPersonalizado={rotuloPersonalizado}
          onLimparPersonalizado={() => {
            setRangePersonalizado(null);
            setPeriodo('mes');
          }}
          onAbrirOS={handleAbrirOS}
          resetKeyAnimacao={resetKeyAnimacao}
        />
      ) : null}

      {aba === 'patio' ? <PatioTab patio={patio.data} isLoading={patio.isLoading} onAbrirOS={handleAbrirOS} /> : null}

      {aba === 'financeiro' ? (
        <FinanceiroTab
          financeiro={financeiro.data}
          isLoading={financeiro.isLoading}
          ocorrenciaResolvendoId={ocorrenciaResolvendoId}
          onAbrirOS={handleAbrirOS}
          onResolverOcorrencia={handleResolverOcorrencia}
        />
      ) : null}

      {aba === 'produtividade' ? (
        <ProdutividadeTab painel={painel.data} produtividade={produtividade.data} isLoading={produtividade.isLoading || painel.isLoading} resetKeyAnimacao={resetKeyAnimacao} />
      ) : null}

      <PeriodoPersonalizadoModal
        visivel={modalPeriodoAberto}
        inicioInicial={rangePersonalizado?.inicio ?? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)}
        fimInicial={rangePersonalizado?.fim ?? new Date()}
        onFechar={() => setModalPeriodoAberto(false)}
        onAplicar={(inicio, fim) => {
          setRangePersonalizado({ inicio, fim });
          setPeriodo('periodo');
          setModalPeriodoAberto(false);
        }}
      />

      <AcaoNecessariaSheet
        visivel={modalAcaoNecessariaAberto}
        onFechar={() => setModalAcaoNecessariaAberto(false)}
        alertasPersistidos={alertasPersistidos.data ?? []}
        onAbrirAlertaPersistido={handleAbrirAlertaPersistido}
        osPrecisamDeVoce={painel.data?.osPrecisamDeVoce ?? []}
        onAbrirOS={handleAbrirOS}
        parados48hCount={contagemPatio}
        onVerPatio={handleVerPatio}
      />
    </SafeAreaView>
  );
}

function subtituloPorAba(
  aba: PainelAba,
  nomeUsuario: string | undefined,
  painel: { periodo: PeriodoPainel; inicio: string; fim: string } | undefined,
  patio: { contadores: { emServico: number; aguardando: number; prontos: number } } | undefined,
): string {
  if (aba === 'patio') {
    const total = patio ? patio.contadores.emServico + patio.contadores.aguardando + patio.contadores.prontos : 0;
    return patio ? `${total} carros no pátio` : '';
  }
  if (aba === 'financeiro' || aba === 'produtividade') {
    return painel ? tituloPeriodo(painel.periodo, painel.inicio, painel.fim) : '';
  }
  return `Olá, ${nomeUsuario ?? ''}`;
}
