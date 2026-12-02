import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BottomSheetModal } from '../../../components/BottomSheetModal';

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const DIAS_SEMANA_ABREV = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

function mesmoDia(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function formatarDataLonga(data: Date): string {
  return `${String(data.getDate()).padStart(2, '0')}/${String(data.getMonth() + 1).padStart(2, '0')}/${data.getFullYear()}`;
}

function gerarCelulasDoMes(ano: number, mes: number): Array<Date | null> {
  const primeiroDia = new Date(ano, mes, 1);
  const diasNoMes = new Date(ano, mes + 1, 0).getDate();
  const celulas: Array<Date | null> = new Array(primeiroDia.getDay()).fill(null);
  for (let dia = 1; dia <= diasNoMes; dia += 1) {
    celulas.push(new Date(ano, mes, dia));
  }
  return celulas;
}

interface CalendarioProps {
  mesVisivel: Date;
  onMudarMes: (data: Date) => void;
  inicio: Date | null;
  fim: Date | null;
  onSelecionarDia: (dia: Date) => void;
  dataMaxima: Date;
}

function CalendarioMensal({ mesVisivel, onMudarMes, inicio, fim, onSelecionarDia, dataMaxima }: CalendarioProps) {
  const celulas = gerarCelulasDoMes(mesVisivel.getFullYear(), mesVisivel.getMonth());

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between px-1">
        <Pressable
          onPress={() => onMudarMes(new Date(mesVisivel.getFullYear(), mesVisivel.getMonth() - 1, 1))}
          hitSlop={8}
          className="p-1"
        >
          <Ionicons name="chevron-back" size={18} color="#0f172a" />
        </Pressable>
        <Text className="text-sm font-semibold text-slate-900">
          {MESES[mesVisivel.getMonth()]} {mesVisivel.getFullYear()}
        </Text>
        <Pressable
          onPress={() => onMudarMes(new Date(mesVisivel.getFullYear(), mesVisivel.getMonth() + 1, 1))}
          hitSlop={8}
          className="p-1"
        >
          <Ionicons name="chevron-forward" size={18} color="#0f172a" />
        </Pressable>
      </View>

      <View className="flex-row">
        {DIAS_SEMANA_ABREV.map((letra, indice) => (
          <View key={indice} className="flex-1 items-center">
            <Text className="text-xs text-slate-400">{letra}</Text>
          </View>
        ))}
      </View>

      <View className="flex-row flex-wrap">
        {celulas.map((dia, indice) => {
          if (!dia) {
            return <View key={indice} style={{ width: `${100 / 7}%` }} className="aspect-square" />;
          }
          const desabilitado = dia > dataMaxima;
          const eInicio = inicio && mesmoDia(dia, inicio);
          const eFim = fim && mesmoDia(dia, fim);
          const dentroDoRange = inicio && fim && dia > inicio && dia < fim;

          return (
            <View key={indice} style={{ width: `${100 / 7}%` }} className="aspect-square items-center justify-center">
              <Pressable
                onPress={() => !desabilitado && onSelecionarDia(dia)}
                disabled={desabilitado}
                className={`h-8 w-8 items-center justify-center rounded-full ${
                  eInicio || eFim ? 'bg-slate-900' : dentroDoRange ? 'bg-slate-200' : ''
                }`}
              >
                <Text
                  className={`text-sm ${
                    desabilitado ? 'text-slate-300' : eInicio || eFim ? 'font-semibold text-white' : 'text-slate-700'
                  }`}
                >
                  {dia.getDate()}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

interface Props {
  visivel: boolean;
  inicioInicial: Date;
  fimInicial: Date;
  onFechar: () => void;
  onAplicar: (inicio: Date, fim: Date) => void;
}

export function PeriodoPersonalizadoModal({ visivel, inicioInicial, fimInicial, onFechar, onAplicar }: Props) {
  const [inicio, setInicio] = useState<Date | null>(inicioInicial);
  const [fim, setFim] = useState<Date | null>(fimInicial);
  const [mesVisivel, setMesVisivel] = useState(new Date(fimInicial.getFullYear(), fimInicial.getMonth(), 1));

  function handleSelecionarDia(dia: Date) {
    if (!inicio || fim) {
      setInicio(dia);
      setFim(null);
      return;
    }
    if (dia < inicio) {
      setInicio(dia);
      return;
    }
    setFim(dia);
  }

  return (
    <BottomSheetModal visivel={visivel} onFechar={onFechar} className="gap-4">
      <Text className="text-lg font-semibold text-slate-900">Escolher período</Text>

      <View className="flex-row justify-between rounded-xl bg-slate-50 px-4 py-3">
        <Text className="text-sm text-slate-600">
          Início <Text className="font-semibold text-slate-900">{inicio ? formatarDataLonga(inicio) : '—'}</Text>
        </Text>
        <Text className="text-sm text-slate-600">
          Fim <Text className="font-semibold text-slate-900">{fim ? formatarDataLonga(fim) : '—'}</Text>
        </Text>
      </View>

      <CalendarioMensal
        mesVisivel={mesVisivel}
        onMudarMes={setMesVisivel}
        inicio={inicio}
        fim={fim}
        onSelecionarDia={handleSelecionarDia}
        dataMaxima={new Date()}
      />

      <Pressable
        onPress={() => inicio && fim && onAplicar(inicio, fim)}
        disabled={!inicio || !fim}
        className="items-center rounded-xl bg-slate-900 py-3.5 active:bg-slate-800 disabled:opacity-40"
      >
        <Text className="text-base font-semibold text-white">Aplicar</Text>
      </Pressable>
    </BottomSheetModal>
  );
}
