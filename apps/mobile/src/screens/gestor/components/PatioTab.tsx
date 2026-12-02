import type { PatioDetalhe } from '@oficina/shared';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { AguardandoSection } from './patio/AguardandoSection';
import { EmServicoCard } from './patio/EmServicoCard';
import { EstadoSelector, type PatioEstado } from './patio/EstadoSelector';
import { ProntosSection } from './patio/ProntosSection';

interface Props {
  patio: PatioDetalhe | undefined;
  isLoading: boolean;
  onAbrirOS: (ordemServicoId: string) => void;
}

export function PatioTab({ patio, isLoading, onAbrirOS }: Props) {
  const [estado, setEstado] = useState<PatioEstado>('emServico');

  if (isLoading || !patio) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator color="#0f172a" />
      </View>
    );
  }

  return (
    <View className="flex-1">
      <EstadoSelector selecionado={estado} onSelecionar={setEstado} contadores={patio.contadores} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 9 }} className="flex-1">
        {estado === 'emServico' && patio.emServico.length === 0 ? (
          <Text className="py-6 text-center text-sm text-slate-400">Nenhum carro em serviço agora</Text>
        ) : null}
        {estado === 'emServico'
          ? patio.emServico.map((item) => <EmServicoCard key={item.ordemServicoId} item={item} onAbrir={onAbrirOS} />)
          : null}

        {estado === 'aguardando' ? (
          <AguardandoSection paradosMais48h={patio.aguardando.paradosMais48h} fila={patio.aguardando.fila} onAbrir={onAbrirOS} />
        ) : null}

        {estado === 'prontos' ? <ProntosSection itens={patio.prontos} onAbrir={onAbrirOS} /> : null}
      </ScrollView>
    </View>
  );
}
