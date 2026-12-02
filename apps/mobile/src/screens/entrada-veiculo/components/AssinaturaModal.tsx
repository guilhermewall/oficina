import { File, Paths } from 'expo-file-system';
import { useRef } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import SignatureScreen, { type SignatureViewRef } from 'react-native-signature-canvas';
import Toast from 'react-native-toast-message';

interface Props {
  visivel: boolean;
  onFechar: () => void;
  onAssinado: (uri: string) => void;
}

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function base64ParaBytes(base64: string): Uint8Array {
  const limpo = base64.replace(/=+$/, '');
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of limpo) {
    const valor = BASE64_CHARS.indexOf(char);
    if (valor === -1) continue;
    buffer = (buffer << 6) | valor;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

// O footer nativo da lib (botões Limpar/Salvar) fica cortado pela WebView em
// telas menores — o container `--body` ocupa 100% da altura e empurra o
// `--footer` pra fora da área visível. Escondemos o footer HTML e usamos
// botões nativos abaixo (ver readSignature()/clearSignature() no rodapé).
const WEB_STYLE = `.m-signature-pad--footer { display: none; }`;

export function AssinaturaModal({ visivel, onFechar, onAssinado }: Props) {
  const signatureRef = useRef<SignatureViewRef>(null);

  function handleOK(dataUrl: string) {
    const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    const bytes = base64ParaBytes(base64);
    const arquivo = new File(Paths.cache, `assinatura-${Date.now()}.png`);
    arquivo.create();
    arquivo.write(bytes);
    onAssinado(arquivo.uri);
    onFechar();
  }

  function handleEmpty() {
    Toast.show({ type: 'info', text1: 'Assine antes de salvar' });
  }

  return (
    <Modal visible={visivel} animationType="slide" onRequestClose={onFechar}>
      {/* Modal do RN abre uma janela nativa própria — precisa de um SafeAreaProvider
          aninhado aqui dentro, senão os insets do app pai não chegam até ele. */}
      <SafeAreaProvider>
        <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right', 'bottom']}>
          <View className="flex-row items-center justify-between px-6 pb-4">
            <Text className="text-lg font-semibold text-slate-900">Assinatura do cliente</Text>
            <Pressable onPress={onFechar}>
              <Text className="text-base text-slate-500">Cancelar</Text>
            </Pressable>
          </View>

          <Text className="px-6 pb-2 text-sm text-slate-500">Assine com o dedo na área abaixo</Text>

          <View className="flex-1 px-6">
            <SignatureScreen ref={signatureRef} onOK={handleOK} onEmpty={handleEmpty} webStyle={WEB_STYLE} />
          </View>

          <View className="flex-row gap-3 px-6 pb-2 pt-3">
            <Pressable
              onPress={() => signatureRef.current?.clearSignature()}
              className="flex-1 items-center rounded-xl border border-slate-200 py-3.5 active:bg-slate-50"
            >
              <Text className="text-base font-semibold text-slate-900">Limpar</Text>
            </Pressable>
            <Pressable
              onPress={() => signatureRef.current?.readSignature()}
              className="flex-1 items-center rounded-xl bg-slate-900 py-3.5 active:bg-slate-800"
            >
              <Text className="text-base font-semibold text-white">Salvar assinatura</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}
