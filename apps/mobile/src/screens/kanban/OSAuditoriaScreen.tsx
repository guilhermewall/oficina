import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ROLE_LABELS, type AuditoriaEventoResumo, type CategoriaEventoAuditoria, type Role, type TipoEventoAuditoria } from '@oficina/shared';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { KanbanStackParamList } from '../../navigation/types';
import { baseURL } from '../../services/api/client';
import { useAuditoriaQuery } from '../../services/api/ordensServicoApi';

type Props = NativeStackScreenProps<KanbanStackParamList, 'OSAuditoria'>;

const ICONE_POR_TIPO: Record<TipoEventoAuditoria, keyof typeof Ionicons.glyphMap> = {
  STATUS_ALTERADO: 'flag-outline',
  DIAGNOSTICO_ATRIBUIDO: 'search-outline',
  DIAGNOSTICO_CONCLUIDO: 'checkmark-done-outline',
  SERVICO_CRIADO: 'pricetag-outline',
  SERVICO_ATRIBUIDO: 'person-add-outline',
  SERVICO_ATRIBUICAO_REMOVIDA: 'person-remove-outline',
  SERVICO_INICIADO: 'play-outline',
  SERVICO_PAUSADO: 'pause-outline',
  SERVICO_RETOMADO: 'play-outline',
  SERVICO_FINALIZADO: 'checkmark-circle-outline',
  ASSINATURA_ENTRADA_COLETADA: 'create-outline',
  ASSINATURA_APROVACAO_COLETADA: 'create-outline',
  FOTO_ADICIONADA: 'camera-outline',
  VIDEO_ADICIONADO: 'videocam-outline',
  AUDIO_ADICIONADO: 'mic-outline',
  PECA_SOLICITADA: 'cube-outline',
  PECA_COTACAO_ADICIONADA: 'pricetags-outline',
  PECA_COMPRA_APROVADA: 'checkmark-circle-outline',
  PECA_RECEBIDA: 'archive-outline',
  PECA_APLICADA: 'build-outline',
  PECA_COBRADA: 'cash-outline',
};

const ABAS: Array<{ chave: 'tudo' | CategoriaEventoAuditoria; label: string }> = [
  { chave: 'tudo', label: 'Tudo' },
  { chave: 'dinheiro', label: 'Dinheiro' },
  { chave: 'pecas', label: 'Peças' },
  { chave: 'tempo', label: 'Tempo' },
];

function roleLabel(role: string | null): string | null {
  if (!role) return null;
  return ROLE_LABELS[role as Role] ?? role;
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? '') + (partes[1]?.[0] ?? '')).toUpperCase();
}

function formatarHoraCurta(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function formatarDataHoraCompleta(iso: string): string {
  const data = new Date(iso);
  const dataStr = data.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
  return `${dataStr} · ${formatarHoraCurta(iso)}`;
}

function formatarMinutos(totalMinutos: number): string {
  const horas = Math.floor(totalMinutos / 60);
  const resto = Math.round(totalMinutos % 60);
  return horas > 0 ? `${horas}h${resto > 0 ? resto.toString().padStart(2, '0') + 'min' : ''}` : `${resto}min`;
}

function motivoLabel(tipo: TipoEventoAuditoria): string {
  return tipo === 'DIAGNOSTICO_CONCLUIDO' || tipo === 'DIAGNOSTICO_ATRIBUIDO' ? 'Parecer do mecânico' : 'Motivo';
}

function EventoLinha({
  evento,
  primeiro,
  ultimo,
  onPressar,
}: {
  evento: AuditoriaEventoResumo;
  primeiro: boolean;
  ultimo: boolean;
  onPressar: () => void;
}) {
  const corIcone = evento.destaque ? '#dc2626' : '#0f172a';

  return (
    <Pressable onPress={onPressar} className="flex-row">
      <View className="items-center" style={{ width: 32 }}>
        <View style={{ width: 2, flex: 1, backgroundColor: primeiro ? 'transparent' : '#cbd5e1' }} />
        <View className={`h-8 w-8 items-center justify-center rounded-full ${evento.destaque ? 'bg-red-100' : 'bg-slate-200'}`}>
          <Ionicons name={ICONE_POR_TIPO[evento.tipo]} size={15} color={corIcone} />
        </View>
        <View style={{ width: 2, flex: 1, backgroundColor: ultimo ? 'transparent' : '#cbd5e1' }} />
      </View>

      <View className="flex-1 pb-5 pl-3 pt-1">
        {evento.destaque ? (
          <View className="gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <View className="flex-row flex-wrap items-center gap-x-2 gap-y-0.5">
              <Text className="text-xs font-bold uppercase text-red-700">Parada</Text>
              <Text className="text-xs text-red-500">
                {formatarDataHoraCompleta(evento.criadoEm)}
                {evento.finalizadoEm ? ` → ${formatarHoraCurta(evento.finalizadoEm)}` : ' · em andamento'}
              </Text>
            </View>
            <Text className="text-sm font-semibold text-slate-900">{evento.descricao}</Text>
            {evento.usuarioNome ? (
              <View className="flex-row items-center gap-2">
                <View className="h-6 w-6 items-center justify-center rounded-full bg-red-200">
                  <Text className="text-[10px] font-bold text-red-800">{iniciais(evento.usuarioNome)}</Text>
                </View>
                <Text className="text-xs text-slate-600">
                  {evento.usuarioNome}
                  {roleLabel(evento.usuarioRole) ? ` · ${roleLabel(evento.usuarioRole)}` : ''}
                </Text>
              </View>
            ) : null}
          </View>
        ) : (
          <>
            <Text className="text-sm leading-5 text-slate-800">{evento.descricao}</Text>
            <Text className="text-xs text-slate-400">
              {formatarDataHoraCompleta(evento.criadoEm)}
              {evento.usuarioNome ? ` · ${evento.usuarioNome}` : ''}
            </Text>
          </>
        )}
      </View>
    </Pressable>
  );
}

function VideoPreview({ url }: { url: string }) {
  const player = useVideoPlayer(url);

  return (
    <VideoView
      player={player}
      style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 12, backgroundColor: '#0f172a' }}
      fullscreenOptions={{ enable: true }}
      nativeControls
    />
  );
}

function EventoDetalheSheet({ evento, onFechar }: { evento: AuditoriaEventoResumo | null; onFechar: () => void }) {
  const ehVideo = evento?.tipo === 'VIDEO_ADICIONADO';
  const ehAssinatura = evento?.tipo === 'ASSINATURA_ENTRADA_COLETADA' || evento?.tipo === 'ASSINATURA_APROVACAO_COLETADA';

  return (
    <Modal visible={!!evento} animationType="slide" transparent onRequestClose={onFechar}>
      <Pressable className="flex-1 justify-end bg-black/40" onPress={onFechar}>
        <Pressable className="gap-4 rounded-t-3xl bg-white px-6 pb-10 pt-5" onPress={(e) => e.stopPropagation()}>
          {evento ? (
            <>
              <View className="flex-row items-center gap-3">
                <View
                  className={`h-9 w-9 items-center justify-center rounded-full ${evento.destaque ? 'bg-red-100' : 'bg-slate-100'}`}
                >
                  <Ionicons name={ICONE_POR_TIPO[evento.tipo]} size={16} color={evento.destaque ? '#dc2626' : '#0f172a'} />
                </View>
                <Text className="flex-1 text-base font-semibold text-slate-900">{evento.descricao}</Text>
              </View>

              <Text className="text-sm text-slate-500">
                {formatarDataHoraCompleta(evento.criadoEm)}
                {evento.finalizadoEm ? ` → ${formatarHoraCurta(evento.finalizadoEm)}` : ''}
              </Text>

              {evento.usuarioNome ? (
                <View className="flex-row items-center gap-2.5 rounded-xl bg-slate-50 px-4 py-3">
                  <View className="h-8 w-8 items-center justify-center rounded-full bg-slate-200">
                    <Text className="text-xs font-bold text-slate-700">{iniciais(evento.usuarioNome)}</Text>
                  </View>
                  <View>
                    <Text className="text-sm font-medium text-slate-900">{evento.usuarioNome}</Text>
                    {roleLabel(evento.usuarioRole) ? (
                      <Text className="text-xs text-slate-500">{roleLabel(evento.usuarioRole)}</Text>
                    ) : null}
                  </View>
                </View>
              ) : null}

              {evento.motivo ? (
                <View className="gap-0.5">
                  <Text className="text-xs font-semibold uppercase text-slate-400">{motivoLabel(evento.tipo)}</Text>
                  <Text className="text-sm text-slate-800">{evento.motivo}</Text>
                </View>
              ) : null}

              {evento.duracaoMinutos !== null ? (
                <View className="flex-row items-center gap-2 rounded-xl bg-slate-50 px-4 py-3">
                  <Ionicons name="time-outline" size={16} color="#0f172a" />
                  <Text className="text-sm text-slate-800">
                    Tempo gasto: <Text className="font-semibold">{formatarMinutos(evento.duracaoMinutos)}</Text>
                  </Text>
                </View>
              ) : null}

              {evento.midiaUrl ? (
                ehVideo ? (
                  <VideoPreview url={`${baseURL}${evento.midiaUrl}`} />
                ) : (
                  <Image
                    source={{ uri: `${baseURL}${evento.midiaUrl}` }}
                    style={{
                      width: '100%',
                      aspectRatio: ehAssinatura ? 3 / 4 : 4 / 3,
                      borderRadius: 12,
                      backgroundColor: '#f1f5f9',
                    }}
                    resizeMode={ehAssinatura ? 'contain' : 'cover'}
                  />
                )
              ) : null}
            </>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function OSAuditoriaScreen({ route, navigation }: Props) {
  const { ordemServicoId } = route.params;
  const auditoria = useAuditoriaQuery(ordemServicoId);
  const [aba, setAba] = useState<'tudo' | CategoriaEventoAuditoria>('tudo');
  const [eventoSelecionado, setEventoSelecionado] = useState<AuditoriaEventoResumo | null>(null);

  const eventos = useMemo(() => {
    const todos = auditoria.data?.eventos ?? [];
    return aba === 'tudo' ? todos : todos.filter((e) => e.categoria === aba);
  }, [auditoria.data, aba]);

  return (
    <SafeAreaView className="flex-1 bg-slate-200">
      <View
        className="gap-4 bg-white px-4 py-3"
        style={{ shadowColor: '#0f172a', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}
      >
        <View className="flex-row items-center gap-3">
          <Pressable onPress={() => navigation.goBack()} hitSlop={8} className="p-1">
            <Ionicons name="arrow-back" size={22} color="#0f172a" />
          </Pressable>
          <View className="flex-1">
            <Text className="text-lg font-bold text-slate-900">Linha do tempo</Text>
            <Text className="text-sm text-slate-500">Tudo o que aconteceu nesta OS</Text>
          </View>
        </View>

        <View className="flex-row gap-2">
          {ABAS.map((item) => {
            const ativa = aba === item.chave;
            return (
              <Pressable
                key={item.chave}
                onPress={() => setAba(item.chave)}
                style={{ flex: 1 }}
                className={`items-center rounded-full py-2 ${ativa ? 'bg-slate-900' : 'bg-slate-100'}`}
              >
                <Text className={`text-sm font-semibold ${ativa ? 'text-white' : 'text-slate-600'}`}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {auditoria.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#0f172a" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 24 }}>
          {auditoria.data?.resumo ? (
            <View className="mb-5 gap-1.5 rounded-xl border border-violet-100 bg-violet-50 px-4 py-3.5">
              <View className="flex-row items-center gap-1.5">
                <Ionicons name="sparkles-outline" size={14} color="#7c3aed" />
                <Text className="text-xs font-semibold text-violet-700">Resumo</Text>
              </View>
              <Text className="text-sm leading-5 text-violet-900">{auditoria.data.resumo}</Text>
            </View>
          ) : null}

          {eventos.length === 0 ? (
            <Text className="pt-6 text-center text-base text-slate-400">Nenhum evento nesta categoria</Text>
          ) : (
            eventos.map((evento, indice) => (
              <EventoLinha
                key={evento.id}
                evento={evento}
                primeiro={indice === 0}
                ultimo={indice === eventos.length - 1}
                onPressar={() => setEventoSelecionado(evento)}
              />
            ))
          )}
        </ScrollView>
      )}

      <EventoDetalheSheet evento={eventoSelecionado} onFechar={() => setEventoSelecionado(null)} />
    </SafeAreaView>
  );
}
