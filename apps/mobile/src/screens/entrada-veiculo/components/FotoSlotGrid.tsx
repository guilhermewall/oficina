import { FOTO_ENTRADA_SLOTS, type OSMidiaResumo } from '@oficina/shared';
import { View } from 'react-native';
import { FotoSlotCard } from './FotoSlotCard';

interface Props {
  ordemServicoId: string;
  midias: OSMidiaResumo[];
}

/** Título e contador ficam no cabeçalho da SecaoEntrada que envolve este grid. */
export function FotoSlotGrid({ ordemServicoId, midias }: Props) {
  const slotsPreenchidos = new Set(midias.filter((m) => m.tipo === 'FOTO_ENTRADA').map((m) => m.slot));

  return (
    <View className="flex-row flex-wrap gap-2">
      {FOTO_ENTRADA_SLOTS.map(({ chave, label }) => (
        <View key={chave} className="w-[31.5%]">
          <FotoSlotCard
            ordemServicoId={ordemServicoId}
            slot={chave}
            label={label}
            preenchida={slotsPreenchidos.has(chave)}
          />
        </View>
      ))}
    </View>
  );
}
