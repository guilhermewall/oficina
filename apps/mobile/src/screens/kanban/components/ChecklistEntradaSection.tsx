import { Ionicons } from '@expo/vector-icons';
import { FOTO_ENTRADA_SLOTS, formatPlacaExibicao, type OrdemServicoDetalhe } from '@oficina/shared';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useUploadMidiaMutation } from '../../../services/api/ordensServicoApi';
import { baseURL } from '../../../services/api/client';
import { AssinaturaModal } from '../../entrada-veiculo/components/AssinaturaModal';
import { assinaturaDoChecklist } from '../checklist/checklistEntrada';
import { formatarDataHora, gerarChecklistPdf } from '../checklist/gerarChecklistPdf';

interface Props {
  os: OrdemServicoDetalhe;
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string | null | undefined }) {
  return (
    <View className="flex-row justify-between gap-3">
      <Text className="text-sm text-slate-500">{rotulo}</Text>
      <Text className="flex-1 text-right text-sm font-medium text-slate-900">{valor || '—'}</Text>
    </View>
  );
}

export function ChecklistEntradaSection({ os }: Props) {
  const [aberto, setAberto] = useState(false);
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null);
  const [assinaturaAberta, setAssinaturaAberta] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const uploadMidia = useUploadMidiaMutation(os.id);

  const realizado = os.confirmadaEm !== null;
  const assinatura = assinaturaDoChecklist(os.midias);

  const fotosEntrada = FOTO_ENTRADA_SLOTS.flatMap((slot) => {
    const midia = os.midias.find((m) => m.tipo === 'FOTO_ENTRADA' && m.slot === slot.chave);
    return midia ? [{ id: midia.id, url: midia.url, legenda: slot.label }] : [];
  });
  const fotosAvaria = os.avarias.flatMap((a) => a.midias.map((m) => ({ id: m.id, url: m.url, legenda: a.descricao })));

  async function exportarPdf() {
    setGerandoPdf(true);
    try {
      const uri = await gerarChecklistPdf(os);
      if (!(await Sharing.isAvailableAsync())) {
        Toast.show({ type: 'error', text1: 'Compartilhamento indisponível neste aparelho' });
        return;
      }
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        UTI: 'com.adobe.pdf',
        dialogTitle: `Checklist de entrada - OS #${os.numero}`,
      });
    } catch {
      Toast.show({ type: 'error', text1: 'Não foi possível gerar o PDF' });
    } finally {
      setGerandoPdf(false);
    }
  }

  function salvarAssinatura(uri: string) {
    uploadMidia.mutate(
      { uri, mimeType: 'image/png', nomeArquivo: 'assinatura-checklist.png', tipo: 'ASSINATURA_CHECKLIST' },
      {
        onSuccess: () => Toast.show({ type: 'success', text1: 'Assinatura salva' }),
        onError: () => Toast.show({ type: 'error', text1: 'Não foi possível salvar a assinatura' }),
      },
    );
  }

  return (
    <View className="gap-3 rounded-xl bg-white px-4 py-3">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Ionicons name="clipboard-outline" size={16} color="#0f172a" />
          <Text className="text-base font-bold text-slate-900">Checklist de entrada</Text>
        </View>
        <View className={`rounded-full px-2.5 py-1 ${realizado ? 'bg-emerald-50' : 'bg-slate-100'}`}>
          <Text className={`text-xs font-semibold ${realizado ? 'text-emerald-700' : 'text-slate-500'}`}>
            {realizado ? 'Realizado' : 'Não realizado'}
          </Text>
        </View>
      </View>

      {!realizado ? (
        <Text className="text-sm text-slate-400">Checklist ainda não realizado</Text>
      ) : (
        <>
          <View className="flex-row gap-2">
            <Pressable
              onPress={() => setAberto((v) => !v)}
              className="flex-1 flex-row items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-2.5 active:bg-slate-50"
            >
              <Ionicons name={aberto ? 'chevron-up' : 'chevron-down'} size={16} color="#0f172a" />
              <Text className="text-sm font-semibold text-slate-900">{aberto ? 'Recolher' : 'Ver checklist'}</Text>
            </Pressable>
            <Pressable
              onPress={exportarPdf}
              disabled={gerandoPdf}
              className="flex-1 flex-row items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2.5 active:bg-slate-800 disabled:opacity-60"
            >
              {gerandoPdf ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Ionicons name="document-text-outline" size={16} color="#fff" />
              )}
              <Text className="text-sm font-semibold text-white">{gerandoPdf ? 'Gerando...' : 'Exportar PDF'}</Text>
            </Pressable>
          </View>

          {aberto ? (
            <View className="gap-4 border-t border-slate-100 pt-3">
              <View className="gap-1.5">
                <Linha rotulo="Feito por" valor={os.criadoPorNome} />
                <Linha rotulo="Finalizado em" valor={formatarDataHora(os.confirmadaEm)} />
                <Linha rotulo="Placa" valor={formatPlacaExibicao(os.veiculo.placa)} />
                <Linha
                  rotulo="Veículo"
                  valor={[os.veiculo.marca, os.veiculo.modelo, os.veiculo.ano].filter(Boolean).join(' ')}
                />
                <Linha rotulo="Km" valor={os.kmEntrada != null ? `${os.kmEntrada.toLocaleString('pt-BR')} km` : null} />
                <Linha rotulo="Combustível" valor={os.combustivelEntrada} />
              </View>

              <View className="gap-2">
                <Text className="text-sm font-semibold text-slate-900">Fotos de entrada</Text>
                {fotosEntrada.length === 0 ? (
                  <Text className="text-sm text-slate-400">Nenhuma foto registrada</Text>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {fotosEntrada.map((f) => (
                      <Pressable key={f.id} onPress={() => setFotoAmpliada(f.url)} className="gap-1">
                        <Image source={{ uri: `${baseURL}${f.url}` }} className="h-20 w-24 rounded-lg bg-slate-100" />
                        <Text className="text-center text-xs text-slate-500">{f.legenda}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                )}
              </View>

              <View className="gap-2">
                <Text className="text-sm font-semibold text-slate-900">Avarias</Text>
                {os.avarias.length === 0 ? (
                  <Text className="text-sm text-slate-400">Nenhuma avaria registrada</Text>
                ) : (
                  os.avarias.map((a) => (
                    <View key={a.id} className="flex-row items-center justify-between gap-3">
                      <Text className="flex-1 text-sm text-slate-900">{a.descricao}</Text>
                      <Text className={`text-xs font-semibold ${a.marcada ? 'text-red-700' : 'text-slate-400'}`}>
                        {a.marcada ? 'Avaria constatada' : 'Não constatada'}
                      </Text>
                    </View>
                  ))
                )}
                {fotosAvaria.length > 0 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {fotosAvaria.map((f) => (
                      <Pressable key={f.id} onPress={() => setFotoAmpliada(f.url)} className="gap-1">
                        <Image source={{ uri: `${baseURL}${f.url}` }} className="h-20 w-24 rounded-lg bg-slate-100" />
                        <Text numberOfLines={1} className="w-24 text-center text-xs text-slate-500">
                          {f.legenda}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                ) : null}
              </View>

              <View className="gap-2">
                <Text className="text-sm font-semibold text-slate-900">Assinatura do cliente</Text>
                {assinatura ? (
                  <View className="gap-1 rounded-lg border border-slate-200 bg-white p-2">
                    <Image
                      source={{ uri: `${baseURL}${assinatura.url}` }}
                      className="h-24 w-full"
                      resizeMode="contain"
                    />
                    <Text className="text-xs text-slate-500">
                      {os.cliente.nome} · {formatarDataHora(assinatura.createdAt)}
                    </Text>
                  </View>
                ) : (
                  <Text className="text-sm text-slate-400">Assinatura ainda não coletada</Text>
                )}
                <Pressable
                  onPress={() => setAssinaturaAberta(true)}
                  disabled={uploadMidia.isPending}
                  className="flex-row items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-2.5 active:bg-slate-50 disabled:opacity-60"
                >
                  {uploadMidia.isPending ? (
                    <ActivityIndicator color="#0f172a" size="small" />
                  ) : (
                    <Ionicons name="create-outline" size={16} color="#0f172a" />
                  )}
                  <Text className="text-sm font-semibold text-slate-900">
                    {assinatura?.tipo === 'ASSINATURA_CHECKLIST' ? 'Refazer assinatura' : 'Coletar assinatura'}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </>
      )}

      <AssinaturaModal
        visivel={assinaturaAberta}
        onFechar={() => setAssinaturaAberta(false)}
        onAssinado={salvarAssinatura}
      />

      <Modal visible={fotoAmpliada !== null} transparent animationType="fade" onRequestClose={() => setFotoAmpliada(null)}>
        <Pressable onPress={() => setFotoAmpliada(null)} className="flex-1 items-center justify-center bg-black/90">
          {fotoAmpliada ? (
            <Image
              source={{ uri: `${baseURL}${fotoAmpliada}` }}
              style={{ width: '100%', height: '80%' }}
              resizeMode="contain"
            />
          ) : null}
          <Text className="pt-3 text-sm text-white/70">Toque para fechar</Text>
        </Pressable>
      </Modal>
    </View>
  );
}
