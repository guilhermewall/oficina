import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

interface Props {
  titulo: string;
  texto: string;
}

/** Violeta é exclusivo de conteúdo gerado por regras/IA — nunca usar essa cor em ação do usuário. */
export function InsightIACard({ titulo, texto }: Props) {
  if (!texto) return null;

  return (
    <View className="gap-1.5 rounded-[13px] border border-violet-200 bg-violet-50 px-3.5 py-3">
      <View className="flex-row items-center gap-1.5">
        <Ionicons name="sparkles-outline" size={14} color="#6D28D9" />
        <Text className="text-[11.5px] font-semibold text-violet-800">{titulo}</Text>
      </View>
      <Text className="text-[12.5px] leading-5 text-violet-950">{texto}</Text>
    </View>
  );
}
