import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { LeituraMensagemResumo, OSMensagemResumo } from '@oficina/shared';
import { isAxiosError } from 'axios';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import type { KanbanStackParamList } from '../../navigation/types';
import { baseURL } from '../../services/api/client';
import {
  useEnviarMensagemFotoMutation,
  useEnviarMensagemMutation,
  useLeiturasMensagensQuery,
  useMarcarMensagensLidasMutation,
  useMensagensOSQuery,
} from '../../services/api/osMensagensApi';
import { useAuthStore } from '../../store/authStore';

// Tipado contra o KanbanStackParamList mas reusado em PainelStackNavigator e
// MecanicoStackNavigator — mesmo padrão de OSAuditoriaScreen/OSDetalheScreen,
// os 3 param lists têm a mesma forma pra rota ChatOS.
type Props = NativeStackScreenProps<KanbanStackParamList, 'ChatOS'>;

function formatHora(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function iniciais(nome: string): string {
  return nome.slice(0, 2).toUpperCase();
}

/** Quem já leu até (pelo menos) essa mensagem — mostrado só na última mensagem minha que cada um leu. */
function VistoPor({ leituras }: { leituras: LeituraMensagemResumo[] }) {
  return (
    <View className="flex-row -space-x-1">
      {leituras.map((leitura) => (
        <View key={leitura.usuarioId} className="h-4 w-4 items-center justify-center rounded-full border border-white bg-emerald-600">
          <Text className="text-[8px] font-bold text-white">{iniciais(leitura.usuarioNome)}</Text>
        </View>
      ))}
    </View>
  );
}

function Bolha({
  mensagem,
  minha,
  vistoPor,
  onAbrirFoto,
}: {
  mensagem: OSMensagemResumo;
  minha: boolean;
  vistoPor: LeituraMensagemResumo[];
  onAbrirFoto: (url: string) => void;
}) {
  return (
    <View className={`mb-3 max-w-[80%] gap-1 ${minha ? 'self-end items-end' : 'self-start items-start'}`}>
      {!minha ? <Text className="px-1 text-xs font-medium text-slate-500">{mensagem.autorNome}</Text> : null}
      <View className={`rounded-2xl px-4 py-2.5 ${minha ? 'bg-slate-900' : 'bg-white'}`}>
        {mensagem.tipo === 'FOTO' && mensagem.url ? (
          <Pressable onPress={() => onAbrirFoto(mensagem.url!)}>
            <Image source={{ uri: `${baseURL}${mensagem.url}` }} className="h-48 w-56 rounded-xl" resizeMode="cover" />
          </Pressable>
        ) : (
          <Text className={`text-base leading-6 ${minha ? 'text-white' : 'text-slate-900'}`}>{mensagem.conteudo}</Text>
        )}
      </View>
      <View className="flex-row items-center gap-1.5 px-1">
        <Text className="text-[11px] text-slate-400">{formatHora(mensagem.createdAt)}</Text>
        {vistoPor.length > 0 ? <VistoPor leituras={vistoPor} /> : null}
      </View>
    </View>
  );
}

export function ChatOSScreen({ route, navigation }: Props) {
  const { ordemServicoId } = route.params;
  const insets = useSafeAreaInsets();
  const usuario = useAuthStore((state) => state.usuario);
  const mensagens = useMensagensOSQuery(ordemServicoId);
  const leituras = useLeiturasMensagensQuery(ordemServicoId);
  const enviarTexto = useEnviarMensagemMutation(ordemServicoId);
  const enviarFoto = useEnviarMensagemFotoMutation(ordemServicoId);
  const marcarLidas = useMarcarMensagensLidasMutation(ordemServicoId);
  const [texto, setTexto] = useState('');
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null);

  // Pra cada participante, acha a última mensagem MINHA que ele já leu — é
  // nela (só nela) que a bolinha "visto por" aparece, igual WhatsApp.
  const vistoPorMensagem = useMemo(() => {
    const mapa = new Map<string, LeituraMensagemResumo[]>();
    if (!mensagens.data || !leituras.data || !usuario) return mapa;

    for (const leitura of leituras.data) {
      const lidaEmMs = new Date(leitura.lidaEm).getTime();
      let ultimaMinhaLida: OSMensagemResumo | null = null;
      for (const m of mensagens.data) {
        if (m.autorId === usuario.id && new Date(m.createdAt).getTime() <= lidaEmMs) {
          ultimaMinhaLida = m;
        }
      }
      if (!ultimaMinhaLida) continue;
      mapa.set(ultimaMinhaLida.id, [...(mapa.get(ultimaMinhaLida.id) ?? []), leitura]);
    }
    return mapa;
  }, [mensagens.data, leituras.data, usuario]);

  // Marca como lida toda vez que a tela ganha foco — cobre tanto "abriu o
  // chat" quanto "voltou pra ele depois de uma mensagem nova chegar".
  useFocusEffect(
    useCallback(() => {
      marcarLidas.mutate();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ordemServicoId]),
  );

  function handleEnviar() {
    if (!texto.trim()) return;
    const conteudo = texto.trim();
    setTexto('');
    enviarTexto.mutate(
      { conteudo },
      {
        onError: (e) => {
          const mensagem = isAxiosError(e) ? (e.response?.data as { message?: string })?.message : undefined;
          Toast.show({ type: 'error', text1: mensagem ?? 'Não foi possível enviar a mensagem' });
        },
      },
    );
  }

  async function handleAnexarFoto() {
    const permissao = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissao.granted) {
      Toast.show({ type: 'error', text1: 'Permissão de câmera negada' });
      return;
    }

    const resultado = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (resultado.canceled || !resultado.assets?.[0]) return;

    const foto = resultado.assets[0];
    enviarFoto.mutate(
      { uri: foto.uri, mimeType: foto.mimeType ?? 'image/jpeg', nomeArquivo: foto.fileName ?? 'foto.jpg' },
      {
        onError: (e) => {
          const mensagem = isAxiosError(e) ? (e.response?.data as { message?: string })?.message : undefined;
          Toast.show({ type: 'error', text1: mensagem ?? 'Não foi possível enviar a foto' });
        },
      },
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-100" edges={['top', 'left', 'right']}>
      <View
        className="flex-row items-center gap-3 bg-white px-4 py-3"
        style={{ shadowColor: '#0f172a', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}
      >
        <Pressable onPress={() => navigation.goBack()} hitSlop={8} className="p-1">
          <Ionicons name="arrow-back" size={22} color="#0f172a" />
        </Pressable>
        <Text className="text-lg font-bold text-slate-900">Chat da OS</Text>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {mensagens.isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#0f172a" />
          </View>
        ) : (
          <FlatList
            data={mensagens.data}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <Bolha
                mensagem={item}
                minha={item.autorId === usuario?.id}
                vistoPor={vistoPorMensagem.get(item.id) ?? []}
                onAbrirFoto={setFotoAmpliada}
              />
            )}
            contentContainerStyle={{ padding: 16, flexGrow: 1, justifyContent: 'flex-end' }}
            ListEmptyComponent={
              <Text className="text-center text-sm text-slate-400">Nenhuma mensagem ainda — comece a conversa.</Text>
            }
          />
        )}

        <View
          className="flex-row items-end gap-2 border-t border-slate-200 bg-white px-3 pt-2"
          style={{ paddingBottom: Math.max(insets.bottom, 8) }}
        >
          <Pressable onPress={handleAnexarFoto} disabled={enviarFoto.isPending} hitSlop={8} className="p-2">
            {enviarFoto.isPending ? (
              <ActivityIndicator color="#0f172a" size="small" />
            ) : (
              <Ionicons name="camera-outline" size={24} color="#0f172a" />
            )}
          </Pressable>
          <TextInput
            className="max-h-28 flex-1 rounded-2xl border border-slate-200 px-4 py-2.5 text-base leading-6 text-slate-900"
            placeholder="Escreva uma mensagem..."
            placeholderTextColor="#94a3b8"
            value={texto}
            onChangeText={setTexto}
            multiline
          />
          <Pressable
            onPress={handleEnviar}
            disabled={enviarTexto.isPending || !texto.trim()}
            className="h-10 w-10 items-center justify-center rounded-full bg-slate-900 active:bg-slate-800 disabled:opacity-40"
          >
            <Ionicons name="arrow-up" size={18} color="white" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={fotoAmpliada !== null} transparent animationType="fade" onRequestClose={() => setFotoAmpliada(null)}>
        <Pressable className="flex-1 items-center justify-center bg-black/90" onPress={() => setFotoAmpliada(null)}>
          <Pressable
            hitSlop={12}
            onPress={() => setFotoAmpliada(null)}
            className="absolute right-5 h-10 w-10 items-center justify-center rounded-full bg-white/10"
            style={{ top: 24 }}
          >
            <Ionicons name="close" size={24} color="white" />
          </Pressable>
          {fotoAmpliada ? (
            <Image source={{ uri: `${baseURL}${fotoAmpliada}` }} style={{ width: '100%', height: '80%' }} resizeMode="contain" />
          ) : null}
        </Pressable>
      </Modal>

      <Toast />
    </SafeAreaView>
  );
}
