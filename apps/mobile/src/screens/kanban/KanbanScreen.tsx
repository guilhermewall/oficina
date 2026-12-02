import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { normalizePlaca, type OrdemServicoResumo, type OrdemServicoStatus } from '@oficina/shared';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { KanbanStackParamList } from '../../navigation/types';
import { useKanbanQuery } from '../../services/api/ordensServicoApi';
import { OSCard } from './components/OSCard';
import { StatTile } from './components/StatTile';
import { StatusChipsBar } from './components/StatusChipsBar';

type Props = NativeStackScreenProps<KanbanStackParamList, 'Kanban'>;

function osCorrespondeABusca(os: OrdemServicoResumo, termoLower: string, termoPlaca: string): boolean {
  const placaOk = termoPlaca.length > 0 && normalizePlaca(os.veiculo.placa).includes(termoPlaca);
  const numeroOk = String(os.numero).includes(termoLower.replace('#', ''));
  const clienteOk = os.cliente.nome.toLowerCase().includes(termoLower);
  return placaOk || numeroOk || clienteOk;
}

export function KanbanScreen({ navigation }: Props) {
  const kanban = useKanbanQuery();
  const [statusSelecionado, setStatusSelecionado] = useState<OrdemServicoStatus>('ENTRADA');
  const [buscaAberta, setBuscaAberta] = useState(false);
  const [termoBusca, setTermoBusca] = useState('');

  const contagens = useMemo(() => {
    const mapa: Partial<Record<OrdemServicoStatus, number>> = {};
    for (const [status, ordens] of Object.entries(kanban.data ?? {})) {
      mapa[status as OrdemServicoStatus] = ordens?.length ?? 0;
    }
    return mapa;
  }, [kanban.data]);

  const totalNoPatio = Object.values(contagens).reduce((soma, valor) => soma + (valor ?? 0), 0);
  const emExecucao = contagens.EM_EXECUCAO ?? 0;
  const aguardandoAprovacao = contagens.AGUARDANDO_APROVACAO ?? 0;
  const atrasadas = useMemo(
    () => Object.values(kanban.data ?? {}).flat().filter((os) => os?.execucao?.atrasada).length,
    [kanban.data],
  );

  const termoLower = termoBusca.trim().toLowerCase();
  const resultadosBusca = useMemo(() => {
    if (!termoLower) return [];
    const termoPlaca = normalizePlaca(termoBusca);
    return Object.values(kanban.data ?? {})
      .flat()
      .filter((os): os is OrdemServicoResumo => !!os && osCorrespondeABusca(os, termoLower, termoPlaca));
  }, [kanban.data, termoLower, termoBusca]);

  const emBusca = termoLower.length > 0;
  const ordensExibidas = emBusca ? resultadosBusca : (kanban.data?.[statusSelecionado] ?? []);

  function fecharBusca() {
    setBuscaAberta(false);
    setTermoBusca('');
  }

  return (
    // Fundo cinza da tela toda: é o que faz o painel branco abaixo "flutuar" por cima.
    // edges sem 'bottom': a tab bar (react-navigation) já reserva o safe-area
    // inferior sozinha — reservar de novo aqui deixava uma faixa cinza vazia
    // entre o conteúdo e a tab bar.
    <SafeAreaView className="flex-1 bg-slate-100" edges={['top', 'left', 'right']}>
      <View
        className="gap-5 rounded-b-3xl bg-white px-6 pb-5 pt-4"
        style={{ shadowColor: '#0f172a', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3 }}
      >
        {buscaAberta ? (
          <View className="flex-row items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5">
            <Ionicons name="search-outline" size={18} color="#64748b" />
            <TextInput
              autoFocus
              className="flex-1 text-base leading-6 text-slate-900"
              placeholder="Placa, nº da OS ou cliente"
              placeholderTextColor="#94a3b8"
              value={termoBusca}
              onChangeText={setTermoBusca}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Pressable onPress={fecharBusca} hitSlop={8}>
              <Ionicons name="close-circle" size={20} color="#94a3b8" />
            </Pressable>
          </View>
        ) : (
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-slate-900">
              <Ionicons name="car-sport-outline" size={20} color="white" />
            </View>
            <View className="flex-1">
              <Text className="text-2xl font-bold text-slate-900">Kanban de OS</Text>
              <Text className="text-sm text-slate-500">{totalNoPatio} no pátio</Text>
            </View>
            <Pressable onPress={() => setBuscaAberta(true)} hitSlop={8} className="p-1">
              <Ionicons name="search-outline" size={22} color="#0f172a" />
            </Pressable>
          </View>
        )}

        {/* Bloco dos indicadores num tom levemente diferente do branco do cabeçalho — outra camada de divisão. */}
        <View className="flex-row gap-2.5 rounded-2xl bg-slate-50 p-2.5">
          <StatTile icon="time-outline" color="#dc2626" label="Atrasadas" valor={atrasadas} />
          <StatTile icon="construct-outline" color="#0284c7" label="Em execução" valor={emExecucao} />
          <StatTile icon="hourglass-outline" color="#ca8a04" label="Aguard. aprov." valor={aguardandoAprovacao} />
        </View>
      </View>

      {emBusca ? (
        <View className="flex-row items-center justify-between px-6 pt-4">
          <Text className="text-sm text-slate-500">
            {resultadosBusca.length} resultado{resultadosBusca.length === 1 ? '' : 's'} pra "{termoBusca}"
          </Text>
          <Pressable onPress={fecharBusca} hitSlop={8}>
            <Text className="text-sm font-semibold text-slate-900">Limpar busca</Text>
          </Pressable>
        </View>
      ) : (
        <View className="gap-3 pt-4">
          <StatusChipsBar selecionado={statusSelecionado} onSelecionar={setStatusSelecionado} contagens={contagens} />
        </View>
      )}

      {kanban.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#0f172a" />
        </View>
      ) : (
        <FlatList
          data={ordensExibidas}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <OSCard os={item} onAbrir={() => navigation.navigate('OSDetalhe', { ordemServicoId: item.id })} />
          )}
          ItemSeparatorComponent={() => <View className="h-3" />}
          contentContainerStyle={{ padding: 24 }}
          ListEmptyComponent={
            <Text className="pt-6 text-center text-base text-slate-400">
              {emBusca ? 'Nenhuma OS encontrada' : 'Nenhuma OS nesta etapa'}
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
}
