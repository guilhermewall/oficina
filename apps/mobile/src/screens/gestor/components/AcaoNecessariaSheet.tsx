import { Ionicons } from '@expo/vector-icons';
import type { AlertaResumo, AuditoriaOcorrenciaResumo, OSPrecisaDeVoceResumo } from '@oficina/shared';
import { AUDITORIA_REGRA_TIPO_LABELS, formatPlacaExibicao } from '@oficina/shared';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Dimensions, Pressable, ScrollView, Text, View } from 'react-native';
import { BottomSheetModal } from '../../../components/BottomSheetModal';
import { useAuditoriaFinanceiraResolvidasQuery } from '../../../services/api/auditoriaFinanceiraApi';
import { formatarMoeda } from '../../../shared/moeda';
import { tempoRelativo } from '../../../shared/tempo';

const ALTURA_MAXIMA = Dimensions.get('window').height * 0.85 - 140;

type Aba = 'acao' | 'resolvido';

interface GrupoAcao {
  chave: string;
  titulo: string;
  cor: string;
  linhas: Array<{ id: string; titulo: string; contexto: string; acaoLabel: string; onPress: () => void }>;
}

interface Props {
  visivel: boolean;
  onFechar: () => void;
  alertasPersistidos: AlertaResumo[];
  onAbrirAlertaPersistido: (alerta: AlertaResumo) => void;
  osPrecisamDeVoce: OSPrecisaDeVoceResumo[];
  onAbrirOS: (ordemServicoId: string) => void;
  parados48hCount: number;
  onVerPatio: () => void;
}

const ROTULO_ALERTA_PERSISTIDO: Record<AlertaResumo['tipo'], string> = {
  ENTRADA_VEICULO: 'Veículo entrou na oficina',
  ENTREGA: 'Veículo entregue',
  VEICULO_PARADO: 'Veículo parado',
};

export function AcaoNecessariaSheet({
  visivel,
  onFechar,
  alertasPersistidos,
  onAbrirAlertaPersistido,
  osPrecisamDeVoce,
  onAbrirOS,
  parados48hCount,
  onVerPatio,
}: Props) {
  const [aba, setAba] = useState<Aba>('acao');
  const resolvidas = useAuditoriaFinanceiraResolvidasQuery(aba === 'resolvido');

  const impactoTotal = useMemo(() => osPrecisamDeVoce.reduce((soma, item) => soma + item.valor, 0), [osPrecisamDeVoce]);

  const grupos = useMemo<GrupoAcao[]>(() => {
    const dinheiro = osPrecisamDeVoce.filter((i) => i.tipo === 'aprovacao_pendente' || i.tipo === 'peca_nao_faturada' || i.tipo === 'margem_abaixo_meta');
    const prazoOS = osPrecisamDeVoce.filter((i) => i.tipo === 'execucao_atrasada');
    const pecas = osPrecisamDeVoce.filter((i) => i.tipo === 'peca_atrasada');

    const resultado: GrupoAcao[] = [];

    if (dinheiro.length > 0) {
      resultado.push({
        chave: 'dinheiro',
        titulo: `DINHEIRO PARADO · ${formatarMoeda(dinheiro.reduce((s, i) => s + i.valor, 0))}`,
        cor: '#B91C1C',
        linhas: dinheiro.map((i) => ({
          id: `${i.tipo}-${i.ordemServicoId}`,
          titulo: i.motivo,
          contexto: `${formatPlacaExibicao(i.veiculoPlaca)} · ${formatarMoeda(i.valor)}`,
          acaoLabel: 'Cobrar',
          onPress: () => onAbrirOS(i.ordemServicoId),
        })),
      });
    }

    const linhasPrazo = prazoOS.map((i) => ({
      id: `${i.tipo}-${i.ordemServicoId}`,
      titulo: i.motivo,
      contexto: `${formatPlacaExibicao(i.veiculoPlaca)} · ${formatarMoeda(i.valor)}`,
      acaoLabel: 'Ver',
      onPress: () => onAbrirOS(i.ordemServicoId),
    }));
    if (parados48hCount > 0) {
      linhasPrazo.unshift({
        id: 'parados-48h',
        titulo: `${parados48hCount} OS paradas há +48h sem avançar`,
        contexto: 'ver detalhe no Pátio',
        acaoLabel: 'Ver pátio',
        onPress: onVerPatio,
      });
    }
    if (linhasPrazo.length > 0) {
      resultado.push({ chave: 'prazo', titulo: `PRAZO · ${linhasPrazo.length}`, cor: '#9A3412', linhas: linhasPrazo });
    }

    if (pecas.length > 0) {
      resultado.push({
        chave: 'pecas',
        titulo: 'PEÇAS',
        cor: '#71717A',
        linhas: pecas.map((i) => ({
          id: `${i.tipo}-${i.ordemServicoId}`,
          titulo: i.motivo,
          contexto: `${formatPlacaExibicao(i.veiculoPlaca)} · ${formatarMoeda(i.valor)}`,
          acaoLabel: 'Cobrar',
          onPress: () => onAbrirOS(i.ordemServicoId),
        })),
      });
    }

    if (alertasPersistidos.length > 0) {
      resultado.push({
        chave: 'sistema',
        titulo: 'NOVIDADES',
        cor: '#71717A',
        linhas: alertasPersistidos.map((a) => ({
          id: a.id,
          titulo: ROTULO_ALERTA_PERSISTIDO[a.tipo],
          contexto: `${a.mensagem} · ${tempoRelativo(a.criadoEm)}`,
          acaoLabel: 'Ver',
          onPress: () => onAbrirAlertaPersistido(a),
        })),
      });
    }

    return resultado;
  }, [osPrecisamDeVoce, alertasPersistidos, parados48hCount, onAbrirOS, onAbrirAlertaPersistido, onVerPatio]);

  const semNadaPendente = grupos.length === 0;

  return (
    <BottomSheetModal visivel={visivel} onFechar={onFechar} className="gap-3.5">
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <Text className="text-lg font-semibold text-slate-900">Avisos</Text>
          <Text className="mt-0.5 text-xs text-slate-500">
            {aba === 'acao'
              ? `Impacto estimado ${formatarMoeda(impactoTotal)}`
              : `${resolvidas.data?.length ?? 0} resolvidas recentemente`}
          </Text>
        </View>
        <Pressable onPress={onFechar} hitSlop={8} className="p-1">
          <Ionicons name="close" size={22} color="#0f172a" />
        </Pressable>
      </View>

      <View className="flex-row gap-1 rounded-xl bg-slate-100 p-1">
        <Pressable onPress={() => setAba('acao')} className={`flex-1 items-center rounded-lg py-2 ${aba === 'acao' ? 'bg-white shadow-sm' : ''}`}>
          <Text className={`text-xs font-semibold ${aba === 'acao' ? 'text-slate-900' : 'text-slate-500'}`}>
            Precisa de ação {osPrecisamDeVoce.length + alertasPersistidos.length > 0 ? `(${osPrecisamDeVoce.length + alertasPersistidos.length})` : ''}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setAba('resolvido')}
          className={`flex-1 items-center rounded-lg py-2 ${aba === 'resolvido' ? 'bg-white shadow-sm' : ''}`}
        >
          <Text className={`text-xs font-semibold ${aba === 'resolvido' ? 'text-slate-900' : 'text-slate-500'}`}>Já resolvido</Text>
        </Pressable>
      </View>

      <ScrollView style={{ maxHeight: ALTURA_MAXIMA }} contentContainerStyle={{ gap: 14 }} showsVerticalScrollIndicator={false}>
        {aba === 'resolvido' ? <ResolvidasLista dados={resolvidas.data} carregando={resolvidas.isLoading} onAbrir={onAbrirOS} /> : null}

        {aba === 'acao' && semNadaPendente ? <Text className="py-8 text-center text-sm text-slate-400">Nada travado agora</Text> : null}

        {aba === 'acao' && !semNadaPendente
          ? grupos.map((grupo) => (
              <View key={grupo.chave} className="gap-1.5">
                <Text className="text-[11px] font-semibold tracking-wide" style={{ color: grupo.cor }}>
                  {grupo.titulo}
                </Text>
                <View className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  {grupo.linhas.map((linha, indice) => (
                    <View
                      key={linha.id}
                      className={`flex-row items-center gap-3 px-3.5 py-3 ${indice > 0 ? 'border-t border-slate-100' : ''}`}
                    >
                      <View className="flex-1">
                        <Text className="text-[13.5px] font-semibold text-slate-900" numberOfLines={1}>
                          {linha.titulo}
                        </Text>
                        <Text className="mt-0.5 text-xs text-slate-500" numberOfLines={1}>
                          {linha.contexto}
                        </Text>
                      </View>
                      <Pressable onPress={linha.onPress} className="rounded-lg bg-slate-900 px-2.5 py-2">
                        <Text className="text-xs font-semibold text-white">{linha.acaoLabel}</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              </View>
            ))
          : null}
      </ScrollView>
    </BottomSheetModal>
  );
}

function rotuloDoDia(resolvidoEm: string, hoje: string, ontem: string): string {
  const dataResolucao = new Date(resolvidoEm).toDateString();
  if (dataResolucao === hoje) return 'HOJE';
  if (dataResolucao === ontem) return 'ONTEM';
  return new Date(resolvidoEm).toLocaleDateString('pt-BR');
}

function agruparPorDia(itens: AuditoriaOcorrenciaResumo[]): Array<{ titulo: string; itens: AuditoriaOcorrenciaResumo[] }> {
  const hoje = new Date().toDateString();
  const ontem = new Date(Date.now() - 86_400_000).toDateString();
  const grupos = new Map<string, AuditoriaOcorrenciaResumo[]>();

  for (const item of itens) {
    if (!item.resolvidoEm) continue;
    const chave = rotuloDoDia(item.resolvidoEm, hoje, ontem);
    const lista = grupos.get(chave) ?? [];
    lista.push(item);
    grupos.set(chave, lista);
  }

  return Array.from(grupos.entries()).map(([titulo, lista]) => ({ titulo, itens: lista }));
}

function ResolvidasLista({
  dados,
  carregando,
  onAbrir,
}: {
  dados: AuditoriaOcorrenciaResumo[] | undefined;
  carregando: boolean;
  onAbrir: (ordemServicoId: string) => void;
}) {
  if (carregando) {
    return (
      <View className="items-center py-8">
        <ActivityIndicator color="#0f172a" />
      </View>
    );
  }

  if (!dados || dados.length === 0) {
    return <Text className="py-8 text-center text-sm text-slate-400">Nada resolvido ainda</Text>;
  }

  return (
    <>
      {agruparPorDia(dados).map((grupo) => (
        <View key={grupo.titulo} className="gap-1.5">
          <Text className="text-[11px] font-semibold tracking-wide text-slate-500">{grupo.titulo}</Text>
          <View className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {grupo.itens.map((item, indice) => (
              <Pressable
                key={item.id}
                onPress={() => onAbrir(item.ordemServicoId)}
                className={`flex-row items-start gap-3 px-3.5 py-3 active:bg-slate-50 ${indice > 0 ? 'border-t border-slate-100' : ''}`}
              >
                <View className="mt-0.5 h-5 w-5 items-center justify-center rounded-full bg-green-50">
                  <Ionicons name="checkmark" size={13} color="#15803d" />
                </View>
                <View className="flex-1">
                  <Text className="text-[13.5px] font-medium text-slate-900">{AUDITORIA_REGRA_TIPO_LABELS[item.tipo]}</Text>
                  <Text className="mt-0.5 text-xs text-slate-500">
                    {item.resolvidoPorNome ?? 'Alguém'} · {item.resolvidoEm ? tempoRelativo(item.resolvidoEm) : ''}
                    {item.impactoValor ? ` · recuperado ${formatarMoeda(item.impactoValor)}` : ''}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </>
  );
}
