import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import type { EntradaStackParamList } from '../../navigation/types';
import { useRecursosOficinaQuery } from '../../services/api/oficinasApi';
import { useCriarOrdemServicoMutation, useRascunhoAbertoQuery, uploadMidia } from '../../services/api/ordensServicoApi';
import { useVeiculoLookupMutation } from '../../services/api/veiculosApi';
import { useEntradaWizardStore } from '../../store/entradaWizardStore';
import { BarraAcoesEntrada } from './components/BarraAcoesEntrada';
import { GravadorAudio } from './components/GravadorAudio';
import { PassosEntrada } from './components/PassosEntrada';
import { PlacaSearchField } from './components/PlacaSearchField';
import { SecaoEntrada } from './components/SecaoEntrada';
import { SintomasFrequentesChips } from './components/SintomasFrequentesChips';
import { VeiculoEncontradoBanner } from './components/VeiculoEncontradoBanner';
import { COMBUSTIVEL_NIVEIS } from './constants';

type Props = NativeStackScreenProps<EntradaStackParamList, 'EntradaVeiculo'>;

export function EntradaVeiculoScreen({ navigation }: Props) {
  const [placa, setPlaca] = useState('');
  const [kmEntrada, setKmEntrada] = useState('');
  const [combustivelEntrada, setCombustivelEntrada] = useState<string | null>(null);
  const [reclamacaoCliente, setReclamacaoCliente] = useState('');
  const [clienteNome, setClienteNome] = useState('');
  const [clienteTelefone, setClienteTelefone] = useState('');
  const [veiculoMarca, setVeiculoMarca] = useState('');
  const [veiculoModelo, setVeiculoModelo] = useState('');

  const rascunhoAberto = useRascunhoAbertoQuery();
  const recursos = useRecursosOficinaQuery();
  const lookupMutation = useVeiculoLookupMutation();
  const criarOrdemServico = useCriarOrdemServicoMutation();
  const audioReclamacaoUri = useEntradaWizardStore((state) => state.audioReclamacaoUri);
  const resetWizard = useEntradaWizardStore((state) => state.reset);

  const resultado = lookupMutation.data;
  const veiculoNaoEncontrado = resultado && !resultado.encontrado;
  const placaCompleta = placa.length >= 7;
  const temReclamacao = reclamacaoCliente.trim().length > 0;

  function handleBuscarPlaca() {
    if (!placaCompleta) return;
    lookupMutation.mutate(placa);
  }

  function avisoDoBotao(): string | null {
    if (!placaCompleta) return 'Informe a placa para continuar';
    if (!temReclamacao) return 'Descreva a reclamação do cliente';
    return null;
  }

  async function handleContinuar() {
    if (!temReclamacao) {
      Toast.show({ type: 'info', text1: 'Descreva a reclamação do cliente' });
      return;
    }

    const os = await criarOrdemServico.mutateAsync({
      placa,
      veiculoId: resultado?.encontrado ? resultado.veiculo.id : undefined,
      cliente: resultado?.encontrado ? { id: resultado.cliente.id } : { nome: clienteNome, telefone: clienteTelefone },
      veiculo: resultado?.encontrado ? undefined : { marca: veiculoMarca, modelo: veiculoModelo },
      kmEntrada: kmEntrada ? Number(kmEntrada) : undefined,
      combustivelEntrada: combustivelEntrada ?? undefined,
      reclamacaoCliente,
    });

    if (audioReclamacaoUri) {
      await uploadMidia(os.id, {
        uri: audioReclamacaoUri,
        mimeType: 'audio/mp4',
        nomeArquivo: 'reclamacao.m4a',
        tipo: 'AUDIO_RECLAMACAO',
      });
    }

    resetWizard();
    navigation.navigate('VistoriaEntrada', { ordemServicoId: os.id });
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-100" edges={['top', 'left', 'right']}>
      <View
        className="gap-4 bg-white px-6 pb-4 pt-4"
        style={{ shadowColor: '#0f172a', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 2 }, elevation: 3 }}
      >
        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-slate-900">
            <Ionicons name="car-sport-outline" size={20} color="white" />
          </View>
          <View className="flex-1">
            <Text className="text-2xl font-bold text-slate-900">Entrada de veículo</Text>
            <Text className="text-sm text-slate-500">Receba o carro e abra a OS</Text>
          </View>
        </View>

        <PassosEntrada atual={1} />
      </View>

      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 12 }}>
        {rascunhoAberto.data ? (
          <Pressable
            onPress={() => navigation.navigate('VistoriaEntrada', { ordemServicoId: rascunhoAberto.data!.id })}
            className="flex-row items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5"
          >
            <Ionicons name="time-outline" size={18} color="#b45309" />
            <Text className="flex-1 text-sm text-amber-800">
              Entrada em andamento — OS #{rascunhoAberto.data.numero}
            </Text>
            <Text className="text-sm font-semibold text-amber-900">Continuar</Text>
          </Pressable>
        ) : null}

        <SecaoEntrada
          icone="pricetag-outline"
          titulo="Placa do veículo"
          descricao="Busque para reaproveitar o cadastro do cliente"
          selo={placaCompleta ? 'Preenchida' : 'Obrigatória'}
          estado={placaCompleta ? 'ok' : 'atencao'}
        >
          <PlacaSearchField
            value={placa}
            onChangeText={setPlaca}
            onBuscar={handleBuscarPlaca}
            buscando={lookupMutation.isPending}
          />

          {resultado?.encontrado ? (
            <VeiculoEncontradoBanner
              veiculo={resultado.veiculo}
              cliente={resultado.cliente}
              passagemAtual={resultado.passagemAtual ?? 1}
            />
          ) : null}
        </SecaoEntrada>

        {veiculoNaoEncontrado ? (
          <SecaoEntrada
            icone="person-add-outline"
            titulo="Cliente e veículo novos"
            descricao="Não achamos essa placa — cadastre o básico"
            selo="Novo"
            estado="atencao"
          >
            <TextInput
              className="rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
              placeholder="Nome do cliente"
              placeholderTextColor="#94a3b8"
              value={clienteNome}
              onChangeText={setClienteNome}
            />
            <TextInput
              className="rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
              placeholder="Telefone"
              placeholderTextColor="#94a3b8"
              keyboardType="phone-pad"
              value={clienteTelefone}
              onChangeText={setClienteTelefone}
            />
            <View className="flex-row gap-2">
              <TextInput
                className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
                placeholder="Marca"
                placeholderTextColor="#94a3b8"
                value={veiculoMarca}
                onChangeText={setVeiculoMarca}
              />
              <TextInput
                className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
                placeholder="Modelo"
                placeholderTextColor="#94a3b8"
                value={veiculoModelo}
                onChangeText={setVeiculoModelo}
              />
            </View>
          </SecaoEntrada>
        ) : null}

        <SecaoEntrada
          icone="speedometer-outline"
          titulo="Como o carro chegou"
          descricao="Registra o estado na recepção"
          selo={kmEntrada || combustivelEntrada ? 'Preenchido' : 'Opcional'}
          estado={kmEntrada || combustivelEntrada ? 'ok' : 'pendente'}
        >
          <View className="gap-1.5">
            <Text className="text-sm font-medium text-slate-700">KM de entrada</Text>
            <TextInput
              className="rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
              keyboardType="numeric"
              placeholder="71008"
              placeholderTextColor="#94a3b8"
              value={kmEntrada}
              onChangeText={setKmEntrada}
            />
          </View>

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-slate-700">Nível de combustível</Text>
            <View className="flex-row flex-wrap gap-2">
              {COMBUSTIVEL_NIVEIS.map((nivel) => (
                <Pressable
                  key={nivel}
                  onPress={() => setCombustivelEntrada(nivel === combustivelEntrada ? null : nivel)}
                  className={`rounded-full border px-3.5 py-2 ${
                    combustivelEntrada === nivel ? 'border-slate-900 bg-slate-900' : 'border-slate-200'
                  }`}
                >
                  <Text className={`text-sm ${combustivelEntrada === nivel ? 'text-white' : 'text-slate-700'}`}>
                    {nivel}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </SecaoEntrada>

        <SecaoEntrada
          icone="chatbubble-ellipses-outline"
          titulo="Reclamação do cliente"
          descricao="O que ele relatou, nas palavras dele"
          selo={temReclamacao ? 'Preenchida' : 'Obrigatória'}
          estado={temReclamacao ? 'ok' : 'atencao'}
        >
          <TextInput
            className="min-h-24 rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
            multiline
            textAlignVertical="top"
            placeholder="Descreva o problema relatado"
            placeholderTextColor="#94a3b8"
            value={reclamacaoCliente}
            onChangeText={setReclamacaoCliente}
          />

          {/* Só oferece ditado se a oficina autorizou IA — senão vira gravação simples. */}
          <GravadorAudio
            onTranscrito={
              recursos.data?.iaAtivada
                ? (texto) => setReclamacaoCliente((atual) => (atual.trim() ? `${atual.trim()}. ${texto}` : texto))
                : undefined
            }
          />

          <SintomasFrequentesChips
            onSelecionar={(sintoma) => setReclamacaoCliente((atual) => (atual ? `${atual}. ${sintoma}` : sintoma))}
          />
        </SecaoEntrada>
      </ScrollView>

      <BarraAcoesEntrada
        rotuloAvancar="Continuar para vistoria"
        onAvancar={handleContinuar}
        avancarDesabilitado={!placaCompleta || !temReclamacao}
        carregando={criarOrdemServico.isPending}
        aviso={avisoDoBotao()}
      />
    </SafeAreaView>
  );
}
