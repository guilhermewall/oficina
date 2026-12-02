import { ActivityIndicator, Pressable, Text } from 'react-native';
import { BottomSheetModal } from '../../../components/BottomSheetModal';
import { useMotivosPausaQuery } from '../../../services/api/motivosPausaApi';

interface Props {
  visivel: boolean;
  onFechar: () => void;
  onSelecionar: (motivoPausaId: string) => void;
}

export function MotivoPausaSheet({ visivel, onFechar, onSelecionar }: Props) {
  const motivos = useMotivosPausaQuery();

  return (
    <BottomSheetModal visivel={visivel} onFechar={onFechar} className="gap-2">
      <Text className="mb-2 text-lg font-semibold text-slate-900">Por que você está pausando?</Text>
      {motivos.isLoading ? (
        <ActivityIndicator color="#0f172a" />
      ) : (
        motivos.data?.map((motivo) => (
          <Pressable
            key={motivo.id}
            onPress={() => onSelecionar(motivo.id)}
            className="rounded-xl border border-slate-200 px-4 py-3 active:bg-slate-50"
          >
            <Text className="text-base text-slate-900">{motivo.nome}</Text>
          </Pressable>
        ))
      )}
    </BottomSheetModal>
  );
}
