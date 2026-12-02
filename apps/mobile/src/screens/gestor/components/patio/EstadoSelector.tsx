import { Pressable, Text, View } from 'react-native';

export type PatioEstado = 'emServico' | 'aguardando' | 'prontos';

interface Props {
  selecionado: PatioEstado;
  onSelecionar: (estado: PatioEstado) => void;
  contadores: { emServico: number; aguardando: number; prontos: number };
}

const OPCOES: Array<{ chave: PatioEstado; label: string; corInativo: string }> = [
  { chave: 'emServico', label: 'Em serviço', corInativo: '#1D4ED8' },
  { chave: 'aguardando', label: 'Aguardando', corInativo: '#B45309' },
  { chave: 'prontos', label: 'Prontos', corInativo: '#15803D' },
];

/** Seletor e indicador ao mesmo tempo — o contador vive na própria faixa, não em cards separados. */
export function EstadoSelector({ selecionado, onSelecionar, contadores }: Props) {
  return (
    <View className="flex-row gap-1.5 border-b border-slate-200 bg-white px-5 pb-3.5 pt-2.5">
      {OPCOES.map((opcao) => {
        const ativo = selecionado === opcao.chave;
        return (
          <Pressable
            key={opcao.chave}
            onPress={() => onSelecionar(opcao.chave)}
            className={`flex-1 items-center rounded-[11px] px-2 py-2.5 ${ativo ? 'bg-slate-900' : 'border border-slate-200 bg-white'}`}
          >
            <Text className="text-lg font-semibold" style={{ color: ativo ? '#FAFAFA' : opcao.corInativo }}>
              {contadores[opcao.chave]}
            </Text>
            <Text className={`text-[11px] font-medium ${ativo ? 'text-slate-300' : 'text-slate-500'}`}>{opcao.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
