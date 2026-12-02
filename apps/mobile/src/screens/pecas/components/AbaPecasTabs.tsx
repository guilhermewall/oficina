import type { AbaPecasCompra, PecasCompraFluxo } from '@oficina/shared';
import { Pressable, ScrollView, Text } from 'react-native';

interface Props {
  selecionada: AbaPecasCompra;
  onSelecionar: (aba: AbaPecasCompra) => void;
  precisaAcaoCount: number;
  contagemPorStatus: PecasCompraFluxo['contagemPorStatus'];
}

export function AbaPecasTabs({ selecionada, onSelecionar, precisaAcaoCount, contagemPorStatus }: Props) {
  const abas: Array<{ chave: AbaPecasCompra; label: string; contagem?: number }> = [
    { chave: 'precisa_acao', label: 'Precisa de ação', contagem: precisaAcaoCount },
    { chave: 'todas', label: 'Todas' },
    { chave: 'solicitada', label: 'Solicitada', contagem: contagemPorStatus.solicitada },
    { chave: 'cotada', label: 'Cotada', contagem: contagemPorStatus.cotada },
    { chave: 'comprada', label: 'Comprada', contagem: contagemPorStatus.comprada },
    { chave: 'recebida', label: 'Recebida', contagem: contagemPorStatus.recebida },
    { chave: 'aplicada_nao_cobrada', label: 'Aplicada não cobrada', contagem: contagemPorStatus.aplicadaNaoCobrada },
    { chave: 'atrasadas', label: 'Atrasadas' },
  ];

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-6">
      {abas.map((aba) => {
        const ativa = selecionada === aba.chave;
        return (
          <Pressable
            key={aba.chave}
            onPress={() => onSelecionar(aba.chave)}
            className={`flex-row items-center gap-1.5 rounded-full px-4 py-2 ${ativa ? 'bg-slate-900' : 'bg-slate-100'}`}
          >
            <Text className={`text-sm font-semibold ${ativa ? 'text-white' : 'text-slate-600'}`}>{aba.label}</Text>
            {aba.contagem !== undefined ? (
              <Text className={`text-xs ${ativa ? 'text-slate-300' : 'text-slate-400'}`}>{aba.contagem}</Text>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
