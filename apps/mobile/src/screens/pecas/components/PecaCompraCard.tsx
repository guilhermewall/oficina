import type { PecaCompraResumo } from '@oficina/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import {
  useAdicionarCotacaoMutation,
  useAplicarPecaMutation,
  useAprovarCompraMutation,
  useCobrarMutation,
  useReceberMutation,
} from '../../../services/api/pecasCompraApi';
import { formatarMoeda } from '../../../shared/moeda';
import { AdicionarCotacaoSheet } from './AdicionarCotacaoSheet';
import { AplicarPecaSheet } from './AplicarPecaSheet';

function Cabecalho({ item }: { item: PecaCompraResumo }) {
  return (
    <View className="flex-row items-start justify-between">
      <View className="flex-1 pr-2">
        <Text className="text-base font-bold text-slate-900">{item.descricao}</Text>
        <Text className="text-xs text-slate-400">
          {item.veiculoPlaca} {item.codigoReferencia ? `· ${item.codigoReferencia}` : ''}
        </Text>
      </View>
      <Text className="text-xs text-slate-400">OS #{item.ordemServicoNumero}</Text>
    </View>
  );
}

function Badge({ texto, cor, fundo }: { texto: string; cor: string; fundo: string }) {
  return (
    <View className={`self-start rounded-full px-2.5 py-1 ${fundo}`}>
      <Text className={`text-xs font-semibold ${cor}`}>{texto}</Text>
    </View>
  );
}

export function PecaCompraCard({ item }: { item: PecaCompraResumo }) {
  const [cotacaoSheetAberta, setCotacaoSheetAberta] = useState(false);
  const [aplicarSheetAberta, setAplicarSheetAberta] = useState(false);

  const adicionarCotacao = useAdicionarCotacaoMutation(item.id);
  const aprovarCompra = useAprovarCompraMutation(item.id);
  const receber = useReceberMutation(item.id);
  const aplicar = useAplicarPecaMutation(item.id);
  const cobrar = useCobrarMutation(item.id);

  const naoCobrada = item.status === 'APLICADA' && !item.cobradoEm;
  const atrasada = item.atrasadaDias !== null;
  const borda = naoCobrada ? 'border-red-300' : atrasada ? 'border-amber-300' : 'border-slate-200';

  return (
    <View className={`gap-2.5 rounded-2xl border bg-white px-4 py-4 shadow-sm ${borda}`}>
      {naoCobrada ? (
        <Badge texto="Aplicada · não cobrada" cor="text-red-700" fundo="bg-red-50" />
      ) : atrasada ? (
        <Badge texto={`Comprada · atrasada ${item.atrasadaDias}d`} cor="text-amber-700" fundo="bg-amber-50" />
      ) : item.status === 'COTADA' ? (
        <Badge texto={`Cotada · ${item.cotacoes.length} preços`} cor="text-sky-700" fundo="bg-sky-50" />
      ) : item.status === 'SOLICITADA' ? (
        <Badge texto="Solicitada" cor="text-slate-600" fundo="bg-slate-100" />
      ) : item.status === 'COMPRADA' ? (
        <Badge texto="Comprada" cor="text-violet-700" fundo="bg-violet-50" />
      ) : item.status === 'RECEBIDA' ? (
        <Badge texto="Recebida" cor="text-emerald-700" fundo="bg-emerald-50" />
      ) : (
        <Badge texto="Aplicada" cor="text-teal-700" fundo="bg-teal-50" />
      )}

      <Cabecalho item={item} />

      {naoCobrada ? (
        <View className="flex-row items-center justify-between pt-1">
          <Text className="text-sm text-slate-500">
            custo {formatarMoeda(item.custoUnitario ?? 0)} · venda sugerida {formatarMoeda(item.precoVendaUnitario ?? 0)}
          </Text>
          <Pressable onPress={() => cobrar.mutate()} disabled={cobrar.isPending} hitSlop={8}>
            {cobrar.isPending ? (
              <ActivityIndicator color="#dc2626" size="small" />
            ) : (
              <Text className="text-sm font-semibold text-red-600">Cobrar</Text>
            )}
          </Pressable>
        </View>
      ) : null}

      {atrasada ? (
        <>
          <Text className="text-sm text-slate-500">
            {item.fornecedorEscolhidoNome} · prometida{' '}
            {item.prazoPrometido ? new Date(item.prazoPrometido).toLocaleDateString('pt-BR') : '—'}
          </Text>
          <View className="rounded-xl bg-amber-50 px-4 py-3">
            <Text className="text-sm text-amber-800">
              Carro parado no elevador há {item.atrasadaDias} dia(s) — custo de ocupação estimado{' '}
              {formatarMoeda(item.custoOcupacaoEstimado ?? 0)}.
            </Text>
          </View>
          <Pressable
            onPress={() => receber.mutate()}
            disabled={receber.isPending}
            className="items-center rounded-lg bg-slate-900 py-2.5 active:bg-slate-800 disabled:opacity-50"
          >
            {receber.isPending ? <ActivityIndicator color="#fff" /> : <Text className="text-sm font-semibold text-white">Marcar recebida</Text>}
          </Pressable>
        </>
      ) : null}

      {item.status === 'COMPRADA' && !atrasada ? (
        <View className="flex-row items-center justify-between pt-1">
          <Text className="text-sm text-slate-500">
            {item.fornecedorEscolhidoNome} · {formatarMoeda(item.custoUnitario ?? 0)}
          </Text>
          <Pressable
            onPress={() => receber.mutate()}
            disabled={receber.isPending}
            className="rounded-lg bg-slate-100 px-3.5 py-2 active:bg-slate-200"
          >
            {receber.isPending ? <ActivityIndicator color="#0f172a" /> : <Text className="text-sm font-semibold text-slate-900">Marcar recebida</Text>}
          </Pressable>
        </View>
      ) : null}

      {item.status === 'COTADA' ? (
        <View className="gap-2 pt-1">
          {item.cotacoes.map((cotacao, index) => (
            <View key={cotacao.id} className="flex-row items-center justify-between">
              <Text className={`text-sm ${index === 0 ? 'font-semibold text-emerald-700' : 'text-slate-600'}`}>
                {cotacao.fornecedorNome} · {cotacao.prazoHoras ? `${cotacao.prazoHoras}h` : 'hoje'}
              </Text>
              <Text className={`text-sm font-semibold ${index === 0 ? 'text-emerald-700' : 'text-slate-700'}`}>
                {formatarMoeda(cotacao.preco)}
              </Text>
            </View>
          ))}
          <View className="flex-row gap-2 pt-1">
            <Pressable
              onPress={() => setCotacaoSheetAberta(true)}
              className="flex-1 items-center rounded-lg border border-slate-200 py-2.5 active:bg-slate-50"
            >
              <Text className="text-sm font-semibold text-slate-900">+ Cotação</Text>
            </Pressable>
            <Pressable
              onPress={() => item.cotacoes[0] && aprovarCompra.mutate({ cotacaoId: item.cotacoes[0].id })}
              disabled={aprovarCompra.isPending}
              className="flex-1 items-center rounded-lg bg-slate-900 py-2.5 active:bg-slate-800 disabled:opacity-50"
            >
              {aprovarCompra.isPending ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-sm font-semibold text-white">Aprovar compra · {formatarMoeda(item.cotacoes[0]?.preco ?? 0)}</Text>
              )}
            </Pressable>
          </View>
        </View>
      ) : null}

      {item.status === 'SOLICITADA' ? (
        <Pressable
          onPress={() => setCotacaoSheetAberta(true)}
          className="items-center rounded-lg bg-slate-100 py-2.5 active:bg-slate-200"
        >
          <Text className="text-sm font-semibold text-slate-900">Adicionar cotação</Text>
        </Pressable>
      ) : null}

      {item.status === 'RECEBIDA' ? (
        <Pressable
          onPress={() => setAplicarSheetAberta(true)}
          className="items-center rounded-lg bg-slate-900 py-2.5 active:bg-slate-800"
        >
          <Text className="text-sm font-semibold text-white">Aplicar peça</Text>
        </Pressable>
      ) : null}

      {item.status === 'APLICADA' && item.cobradoEm ? (
        <Text className="text-sm text-slate-400">
          custo {formatarMoeda(item.custoUnitario ?? 0)} · vendido por {formatarMoeda(item.precoVendaUnitario ?? 0)} · cobrado
        </Text>
      ) : null}

      <AdicionarCotacaoSheet
        visivel={cotacaoSheetAberta}
        onFechar={() => setCotacaoSheetAberta(false)}
        carregando={adicionarCotacao.isPending}
        onConfirmar={(input) => {
          adicionarCotacao.mutate(input, { onSuccess: () => setCotacaoSheetAberta(false) });
        }}
      />
      <AplicarPecaSheet
        visivel={aplicarSheetAberta}
        onFechar={() => setAplicarSheetAberta(false)}
        carregando={aplicar.isPending}
        onConfirmar={(precoVendaUnitario) => {
          aplicar.mutate({ precoVendaUnitario }, { onSuccess: () => setAplicarSheetAberta(false) });
        }}
      />
    </View>
  );
}
