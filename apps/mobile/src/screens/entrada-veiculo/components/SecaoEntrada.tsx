import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

type Estado = 'pendente' | 'ok' | 'atencao';

interface Props {
  icone: keyof typeof Ionicons.glyphMap;
  titulo: string;
  /** Explica o que fazer aqui — só aparece quando ajuda de verdade. */
  descricao?: string;
  /** Contador ou status curto no canto direito: "3 de 6", "Enviado", "Faltando". */
  selo?: string;
  estado?: Estado;
  children: ReactNode;
}

const COR_SELO: Record<Estado, string> = {
  pendente: 'bg-slate-100 text-slate-500',
  ok: 'bg-emerald-50 text-emerald-700',
  atencao: 'bg-amber-50 text-amber-700',
};

export function SecaoEntrada({ icone, titulo, descricao, selo, estado = 'pendente', children }: Props) {
  const [fundo, texto] = COR_SELO[estado].split(' ');

  return (
    <View
      className="gap-3 rounded-2xl bg-white px-4 py-4"
      style={{ shadowColor: '#0f172a', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}
    >
      <View className="flex-row items-center gap-2.5">
        <View className="h-8 w-8 items-center justify-center rounded-lg bg-slate-100">
          <Ionicons name={icone} size={16} color="#0f172a" />
        </View>
        <View className="flex-1">
          <Text className="text-base font-semibold text-slate-900">{titulo}</Text>
          {descricao ? <Text className="text-xs text-slate-500">{descricao}</Text> : null}
        </View>
        {selo ? (
          <View className={`rounded-full px-2.5 py-1 ${fundo}`}>
            <Text className={`text-xs font-semibold ${texto}`}>{selo}</Text>
          </View>
        ) : null}
      </View>

      {children}
    </View>
  );
}
