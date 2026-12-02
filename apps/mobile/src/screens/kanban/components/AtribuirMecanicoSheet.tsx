import { ActivityIndicator, Pressable, Text } from 'react-native';
import { BottomSheetModal } from '../../../components/BottomSheetModal';
import { useMecanicosQuery } from '../../../services/api/usuariosApi';

interface Props {
  visivel: boolean;
  onFechar: () => void;
  onSelecionar: (usuarioId: string) => void;
}

export function AtribuirMecanicoSheet({ visivel, onFechar, onSelecionar }: Props) {
  const mecanicos = useMecanicosQuery();

  return (
    <BottomSheetModal visivel={visivel} onFechar={onFechar} className="gap-2">
      <Text className="mb-2 text-lg font-semibold text-slate-900">Atribuir a qual mecânico?</Text>
      {mecanicos.isLoading ? (
        <ActivityIndicator color="#0f172a" />
      ) : mecanicos.data?.length === 0 ? (
        <Text className="text-sm text-slate-500">Nenhum mecânico cadastrado</Text>
      ) : (
        mecanicos.data?.map((mecanico) => (
          <Pressable
            key={mecanico.id}
            onPress={() => onSelecionar(mecanico.id)}
            className="rounded-xl border border-slate-200 px-4 py-3 active:bg-slate-50"
          >
            <Text className="text-base text-slate-900">{mecanico.nome}</Text>
          </Pressable>
        ))
      )}
    </BottomSheetModal>
  );
}
