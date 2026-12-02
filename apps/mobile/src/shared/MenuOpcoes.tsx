import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface OpcaoMenu {
  icone: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  destrutivo?: boolean;
}

/**
 * 'topo-direita' ancora abaixo de um ícone no cabeçalho da tela;
 * 'rodape-direita' sobe a partir da tab bar (usado pela aba "Mais").
 */
type Ancoragem = 'topo-direita' | 'rodape-direita';

interface Props {
  visivel: boolean;
  onFechar: () => void;
  opcoes: OpcaoMenu[];
  ancoragem?: Ancoragem;
  /** Cabeçalho opcional — ex: nome e cargo de quem está logado. */
  titulo?: string;
  subtitulo?: string;
}

/** Altura aproximada da tab bar do React Navigation (sem o safe-area, somado à parte). */
const ALTURA_TAB_BAR = 52;

export function MenuOpcoes({ visivel, onFechar, opcoes, ancoragem = 'topo-direita', titulo, subtitulo }: Props) {
  const insets = useSafeAreaInsets();
  const noRodape = ancoragem === 'rodape-direita';

  return (
    <Modal visible={visivel} transparent animationType="fade" onRequestClose={onFechar}>
      <Pressable className="flex-1 bg-black/20" onPress={onFechar}>
        <View
          className={`flex-1 items-end px-4 ${noRodape ? 'justify-end' : 'justify-start'}`}
          style={noRodape ? { paddingBottom: ALTURA_TAB_BAR + insets.bottom + 8 } : { paddingTop: insets.top + 52 }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="min-w-56 gap-0.5 rounded-2xl bg-white p-1.5"
            style={{ shadowColor: '#0f172a', shadowOpacity: 0.18, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 12 }}
          >
            {titulo ? (
              <View className="gap-0.5 px-3.5 pb-2.5 pt-2">
                <Text className="text-base font-bold text-slate-900">{titulo}</Text>
                {subtitulo ? <Text className="text-xs text-slate-500">{subtitulo}</Text> : null}
              </View>
            ) : null}

            {opcoes.map((opcao, indice) => (
              <Pressable
                key={opcao.label}
                onPress={() => {
                  onFechar();
                  opcao.onPress();
                }}
                className={`flex-row items-center gap-3 rounded-xl px-3.5 py-3.5 active:bg-slate-50 ${
                  indice > 0 || titulo ? 'border-t border-slate-100' : ''
                }`}
              >
                <Ionicons name={opcao.icone} size={19} color={opcao.destrutivo ? '#dc2626' : '#0f172a'} />
                <Text className={`text-base font-medium ${opcao.destrutivo ? 'text-red-600' : 'text-slate-900'}`}>
                  {opcao.label}
                </Text>
              </Pressable>
            ))}
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}
