import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import type { MaisStackParamList } from '../../navigation/types';
import { useCriarCustoFuncionarioMutation, useFuncionariosCustoQuery } from '../../services/api/funcionariosApi';
import { formatarMoeda } from '../../shared/moeda';

type Props = NativeStackScreenProps<MaisStackParamList, 'FuncionarioCustoForm'>;

function Campo({
  label,
  value,
  onChangeText,
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
}) {
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-slate-700">{label}</Text>
      <TextInput
        className="rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
        keyboardType="numeric"
        placeholder={placeholder}
        placeholderTextColor="#94a3b8"
        value={value}
        onChangeText={onChangeText}
      />
    </View>
  );
}

export function FuncionarioCustoFormScreen({ route, navigation }: Props) {
  const { usuarioId, usuarioNome } = route.params;
  const funcionarios = useFuncionariosCustoQuery();
  const criarCusto = useCriarCustoFuncionarioMutation(usuarioId);

  const custoAtual = funcionarios.data?.find((f) => f.usuarioId === usuarioId)?.custoVigente;

  const [salarioBase, setSalarioBase] = useState(custoAtual ? String(custoAtual.salarioBase) : '');
  const [encargosPct, setEncargosPct] = useState(custoAtual ? String(custoAtual.encargosPct) : '30');
  const [provisaoFeriasPct, setProvisaoFeriasPct] = useState(custoAtual ? String(custoAtual.provisaoFeriasPct) : '8.33');
  const [provisaoDecimoPct, setProvisaoDecimoPct] = useState(custoAtual ? String(custoAtual.provisaoDecimoPct) : '8.33');
  const [beneficiosMensais, setBeneficiosMensais] = useState(custoAtual ? String(custoAtual.beneficiosMensais) : '');
  const [horasProdutivasMes, setHorasProdutivasMes] = useState(custoAtual ? String(custoAtual.horasProdutivasMes) : '160');

  async function handleSalvar() {
    if (!salarioBase || !beneficiosMensais || !horasProdutivasMes) {
      Toast.show({ type: 'info', text1: 'Preencha ao menos salário, benefícios e horas produtivas' });
      return;
    }

    try {
      await criarCusto.mutateAsync({
        salarioBase: Number(salarioBase),
        encargosPct: Number(encargosPct || 0),
        provisaoFeriasPct: Number(provisaoFeriasPct || 0),
        provisaoDecimoPct: Number(provisaoDecimoPct || 0),
        beneficiosMensais: Number(beneficiosMensais),
        horasProdutivasMes: Number(horasProdutivasMes),
      });
      Toast.show({ type: 'success', text1: 'Custo atualizado' });
      navigation.goBack();
    } catch (e) {
      const mensagem = isAxiosError(e) ? (e.response?.data as { message?: string })?.message : undefined;
      Toast.show({ type: 'error', text1: mensagem ?? 'Não foi possível salvar o custo' });
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      <View className="flex-row items-center gap-3 border-b border-slate-100 px-4 py-3">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8} className="p-1">
          <Ionicons name="arrow-back" size={22} color="#0f172a" />
        </Pressable>
        <Text className="text-lg font-bold text-slate-900">{usuarioNome}</Text>
      </View>

      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
        <View className="gap-5 px-6 py-6">
          {custoAtual ? (
            <View className="rounded-xl bg-slate-50 px-4 py-3">
              <Text className="text-sm text-slate-500">Custo vigente hoje</Text>
              <Text className="text-lg font-bold text-slate-900">
                {formatarMoeda(custoAtual.custoHoraProdutiva)} / hora produtiva
              </Text>
            </View>
          ) : null}

          <Campo label="Salário base (R$)" value={salarioBase} onChangeText={setSalarioBase} placeholder="3000" />
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Campo label="Encargos (%)" value={encargosPct} onChangeText={setEncargosPct} placeholder="30" />
            </View>
            <View className="flex-1">
              <Campo label="Provisão férias (%)" value={provisaoFeriasPct} onChangeText={setProvisaoFeriasPct} placeholder="8.33" />
            </View>
          </View>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Campo label="Provisão 13º (%)" value={provisaoDecimoPct} onChangeText={setProvisaoDecimoPct} placeholder="8.33" />
            </View>
            <View className="flex-1">
              <Campo label="Benefícios (R$/mês)" value={beneficiosMensais} onChangeText={setBeneficiosMensais} placeholder="600" />
            </View>
          </View>
          <Campo
            label="Horas produtivas/mês"
            value={horasProdutivasMes}
            onChangeText={setHorasProdutivasMes}
            placeholder="160"
          />

          <Text className="text-xs text-slate-400">
            Salvar cria um novo registro de custo a partir de hoje — o histórico de serviços já feitos continua usando o
            valor anterior.
          </Text>

          <Pressable
            onPress={handleSalvar}
            disabled={criarCusto.isPending}
            className="items-center rounded-xl bg-slate-900 py-4 active:bg-slate-800 disabled:opacity-40"
          >
            {criarCusto.isPending ? <ActivityIndicator color="#fff" /> : <Text className="text-base font-semibold text-white">Salvar custo</Text>}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
