import { Ionicons } from '@expo/vector-icons';
import type { ClienteResumo, VeiculoResumo } from '@oficina/shared';
import { Text, View } from 'react-native';

interface Props {
  veiculo: VeiculoResumo;
  cliente: ClienteResumo;
  passagemAtual: number;
}

function ordinal(n: number): string {
  return `${n}ª`;
}

export function VeiculoEncontradoBanner({ veiculo, cliente, passagemAtual }: Props) {
  const detalhes = [veiculo.marca, veiculo.modelo, veiculo.ano ? String(veiculo.ano) : null, veiculo.combustivel]
    .filter(Boolean)
    .join(' · ');

  return (
    <View className="flex-row items-start gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3">
      <Ionicons name="checkmark-circle" size={20} color="#16a34a" />
      <View className="flex-1 gap-0.5">
        <Text className="text-sm font-semibold text-green-800">Encontrado na base</Text>
        <Text className="text-sm text-green-700">{detalhes}</Text>
        <Text className="text-sm text-green-700">
          {cliente.nome} · {ordinal(passagemAtual)} passagem na oficina
        </Text>
      </View>
    </View>
  );
}
