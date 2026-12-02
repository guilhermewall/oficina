import { ActivityIndicator, Pressable, Text, View } from 'react-native';

interface Props {
  /** Texto do botão principal. */
  rotuloAvancar: string;
  onAvancar: () => void;
  avancarDesabilitado?: boolean;
  carregando?: boolean;
  onVoltar?: () => void;
  /** Aviso curto acima dos botões — ex: "Informe a placa para continuar". */
  aviso?: string | null;
}

/**
 * Fica fixa no rodapé (fora do ScrollView) para o gestor nunca perder o botão de
 * avançar no meio de um formulário longo.
 */
export function BarraAcoesEntrada({
  rotuloAvancar,
  onAvancar,
  avancarDesabilitado,
  carregando,
  onVoltar,
  aviso,
}: Props) {
  return (
    <View
      className="gap-2 border-t border-slate-200 bg-white px-6 pb-3 pt-3"
      style={{ shadowColor: '#0f172a', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: -4 }, elevation: 8 }}
    >
      {aviso ? <Text className="text-center text-xs text-amber-700">{aviso}</Text> : null}

      <View className="flex-row gap-3">
        {onVoltar ? (
          <Pressable
            onPress={onVoltar}
            className="flex-1 items-center rounded-xl border border-slate-200 py-3.5 active:bg-slate-50"
          >
            <Text className="text-base font-medium text-slate-900">Voltar</Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={onAvancar}
          disabled={avancarDesabilitado || carregando}
          className={`items-center rounded-xl bg-slate-900 py-3.5 active:bg-slate-800 disabled:opacity-40 ${onVoltar ? 'flex-1' : 'w-full'}`}
        >
          {carregando ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-base font-semibold text-white">{rotuloAvancar}</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}
