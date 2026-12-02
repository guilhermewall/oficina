import { Ionicons } from '@expo/vector-icons';
import { Fragment } from 'react';
import { Text, View } from 'react-native';

const PASSOS = ['Veículo', 'Vistoria', 'Revisão'] as const;

interface Props {
  /** 1, 2 ou 3 — qual etapa está aberta agora. */
  atual: 1 | 2 | 3;
}

export function PassosEntrada({ atual }: Props) {
  return (
    <View className="w-full flex-row items-start">
      {PASSOS.map((label, indice) => {
        const numero = indice + 1;
        const concluido = numero < atual;
        const ehAtual = numero === atual;
        const ultimo = indice === PASSOS.length - 1;

        return (
          <Fragment key={label}>
            <View className="items-center" style={{ width: 56 }}>
              <View
                className={`h-7 w-7 items-center justify-center rounded-full ${
                  concluido ? 'bg-emerald-600' : ehAtual ? 'bg-slate-900' : 'bg-slate-200'
                }`}
              >
                {concluido ? (
                  <Ionicons name="checkmark" size={15} color="white" />
                ) : (
                  <Text className={`text-xs font-bold ${ehAtual ? 'text-white' : 'text-slate-500'}`}>{numero}</Text>
                )}
              </View>
              <Text
                className={`mt-1.5 text-[11px] ${ehAtual ? 'font-semibold text-slate-900' : 'text-slate-400'}`}
                numberOfLines={1}
              >
                {label}
              </Text>
            </View>

            {!ultimo ? <View className={`mt-3.5 h-0.5 flex-1 ${concluido ? 'bg-emerald-600' : 'bg-slate-200'}`} /> : null}
          </Fragment>
        );
      })}
    </View>
  );
}
