/**
 * Script avulso — gera ~75 dias de OS entregues (com serviço, mecânico, tempo
 * e peça aplicada) pra alimentar o gráfico Faturamento×Custo e os totais do
 * Painel do Gestor com dado histórico plausível. Também garante custo/hora
 * limpo e retroativo pros mecânicos (substituindo os valores de teste usados
 * durante o desenvolvimento do Corte 2).
 *
 * Rodar com: npx ts-node prisma/seed-historico-painel.ts
 */
import { OSPecaStatus, OSServicoStatus, OrdemServicoStatus, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const MARCADOR = '[HIST]';
const DIA_MS = 24 * 60 * 60 * 1000;
const DIAS_HISTORICO = 75;

const CLIENTES = [
  'Juliana Prado', 'André Barros', 'Renata Xavier', 'Vinícius Rocha', 'Carla Menezes',
  'Gustavo Lima', 'Fernanda Dias', 'Thiago Souza', 'Simone Cardoso', 'Leandro Farias',
  'Priscila Nogueira', 'Rodrigo Teixeira', 'Aline Batista', 'Marcelo Pires', 'Débora Ramos',
];

const VEICULOS = [
  { marca: 'Honda', modelo: 'Civic' },
  { marca: 'Volkswagen', modelo: 'Gol' },
  { marca: 'Fiat', modelo: 'Argo' },
  { marca: 'Renault', modelo: 'Kwid' },
  { marca: 'Hyundai', modelo: 'HB20' },
  { marca: 'Chevrolet', modelo: 'Onix' },
  { marca: 'Jeep', modelo: 'Renegade' },
  { marca: 'Toyota', modelo: 'Corolla' },
  { marca: 'Fiat', modelo: 'Toro' },
  { marca: 'Nissan', modelo: 'Kicks' },
  { marca: 'Ford', modelo: 'Ka' },
  { marca: 'Peugeot', modelo: '208' },
];

const SERVICOS_CATALOGO = [
  { descricao: 'Troca de óleo e filtro', min: 40, valor: 180 },
  { descricao: 'Revisão de freios', min: 90, valor: 320 },
  { descricao: 'Alinhamento e balanceamento', min: 60, valor: 150 },
  { descricao: 'Troca de correia dentada', min: 180, valor: 750 },
  { descricao: 'Revisão geral', min: 150, valor: 520 },
  { descricao: 'Troca de amortecedores', min: 200, valor: 680 },
  { descricao: 'Diagnóstico elétrico', min: 100, valor: 250 },
  { descricao: 'Troca de embreagem', min: 240, valor: 980 },
  { descricao: 'Ar condicionado — recarga', min: 50, valor: 220 },
  { descricao: 'Suspensão dianteira', min: 150, valor: 600 },
];

const PECAS_CATALOGO = [
  { descricao: 'Pastilha de freio', custo: 90, venda: 160 },
  { descricao: 'Amortecedor', custo: 160, venda: 260 },
  { descricao: 'Correia dentada', custo: 140, venda: 230 },
  { descricao: 'Bateria', custo: 280, venda: 420 },
  { descricao: 'Kit embreagem', custo: 380, venda: 560 },
];

function aleatorio<T>(lista: readonly T[]): T {
  return lista[Math.floor(Math.random() * lista.length)];
}
function inteiroEntre(min: number, max: number): number {
  return Math.floor(min + Math.random() * (max - min + 1));
}
function placaAleatoria(): string {
  const letras = Array.from({ length: 3 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join('');
  return `${letras}${inteiroEntre(1000, 9999)}`;
}
function diasAtras(n: number): Date {
  return new Date(Date.now() - n * DIA_MS);
}

async function garantirClienteVeiculo(oficinaId: string) {
  const clienteNome = aleatorio(CLIENTES);
  const cliente = await prisma.cliente.create({ data: { oficinaId, nome: clienteNome } });
  const { marca, modelo } = aleatorio(VEICULOS);
  const veiculo = await prisma.veiculo.create({
    data: { oficinaId, clienteId: cliente.id, placa: placaAleatoria(), marca, modelo, ano: inteiroEntre(2016, 2024) },
  });
  return { cliente, veiculo };
}

async function criarOSEntregueHistorica(
  oficinaId: string,
  gestorId: string,
  mecanicos: Array<{ id: string }>,
  diaEntrega: Date,
) {
  const { cliente, veiculo } = await garantirClienteVeiculo(oficinaId);
  const duracaoDias = inteiroEntre(1, 4);
  const criadoEm = new Date(diaEntrega.getTime() - duracaoDias * DIA_MS);

  const os = await prisma.ordemServico.create({
    data: {
      oficinaId,
      clienteId: cliente.id,
      veiculoId: veiculo.id,
      criadoPorId: gestorId,
      status: OrdemServicoStatus.ENTREGUE,
      statusDesde: diaEntrega,
      confirmadaEm: criadoEm,
      createdAt: criadoEm,
      reclamacaoCliente: `${MARCADOR} atendimento de rotina`,
    },
  });

  await prisma.oSHistorico.createMany({
    data: [
      { ordemServicoId: os.id, statusAnterior: null, statusNovo: OrdemServicoStatus.ENTRADA, alteradoPorId: gestorId, criadoEm },
      { ordemServicoId: os.id, statusAnterior: OrdemServicoStatus.EM_TESTE, statusNovo: OrdemServicoStatus.ENTREGUE, alteradoPorId: gestorId, criadoEm: diaEntrega },
    ],
  });

  const quantidadeServicos = inteiroEntre(1, 2);
  for (let i = 0; i < quantidadeServicos; i += 1) {
    const catalogo = aleatorio(SERVICOS_CATALOGO);
    const mecanico = aleatorio(mecanicos);
    const servico = await prisma.oSServico.create({
      data: {
        ordemServicoId: os.id,
        descricao: catalogo.descricao,
        tempoPrevistoMinutos: catalogo.min,
        valorCobrado: catalogo.valor,
        status: OSServicoStatus.CONCLUIDO,
        criadoPorId: gestorId,
      },
    });
    await prisma.oSServicoAtribuicao.create({
      data: { osServicoId: servico.id, usuarioId: mecanico.id, atribuidoPorId: gestorId },
    });

    const diaTrabalho = new Date(diaEntrega.getTime() - inteiroEntre(0, duracaoDias - 1) * DIA_MS);
    const duracaoMinutos = Math.max(20, catalogo.min + inteiroEntre(-15, 25));
    const inicio = new Date(diaTrabalho.getTime() - duracaoMinutos * 60 * 1000);
    await prisma.apontamentoTempo.create({
      data: { osServicoId: servico.id, usuarioId: mecanico.id, tipo: 'PRODUTIVO', iniciadoEm: inicio, finalizadoEm: diaTrabalho },
    });
  }

  if (Math.random() < 0.5) {
    const peca = aleatorio(PECAS_CATALOGO);
    const aplicadoEm = new Date(diaEntrega.getTime() - inteiroEntre(0, duracaoDias - 1) * DIA_MS);
    await prisma.oSPeca.create({
      data: {
        ordemServicoId: os.id,
        descricaoAvulsa: peca.descricao,
        quantidade: 1,
        status: OSPecaStatus.APLICADA,
        custoUnitario: peca.custo,
        precoVendaUnitario: peca.venda,
        aplicadoEm,
        aplicadoPorId: aleatorio(mecanicos).id,
        solicitadoPorId: gestorId,
      },
    });
  }

  return os;
}

async function main() {
  const jaRodou = await prisma.ordemServico.count({ where: { reclamacaoCliente: { startsWith: MARCADOR } } });
  if (jaRodou > 0) {
    console.log(`Já existem ${jaRodou} OS históricas — nada a fazer (apague as OS com reclamação "${MARCADOR}..." antes de rodar de novo).`);
    return;
  }

  const oficina = await prisma.oficina.findUniqueOrThrow({ where: { cnpj: '00000000000100' } });
  const gestor = await prisma.usuario.findUniqueOrThrow({ where: { email: 'gestor@oficina.dev' } });
  const mecanicos = await prisma.usuario.findMany({ where: { oficinaId: oficina.id, role: 'MECANICO', ativo: true } });

  if (mecanicos.length === 0) {
    throw new Error('Nenhum mecânico encontrado — rode antes o seed-demo-kanban.ts');
  }

  console.log(`Garantindo custo/hora limpo e retroativo pra ${mecanicos.length} mecânico(s)...`);
  const vigenciaBase = diasAtras(DIAS_HISTORICO + 30);
  const CUSTOS: Record<string, { salarioBase: number; horasProdutivasMes: number }> = {};
  const valoresPadrao = [
    { salarioBase: 2600, horasProdutivasMes: 160 },
    { salarioBase: 3000, horasProdutivasMes: 160 },
    { salarioBase: 3400, horasProdutivasMes: 168 },
  ];
  for (const [i, mecanico] of mecanicos.entries()) {
    const vigente = await prisma.custoFuncionario.findFirst({ where: { usuarioId: mecanico.id, vigenciaFim: null } });
    if (vigente) {
      // Fecha o registro de teste anterior e substitui por um limpo, retroativo.
      await prisma.custoFuncionario.update({ where: { id: vigente.id }, data: { vigenciaFim: vigenciaBase } });
    }
    const valores = valoresPadrao[i % valoresPadrao.length];
    await prisma.custoFuncionario.create({
      data: {
        usuarioId: mecanico.id,
        salarioBase: valores.salarioBase,
        encargosPct: 30,
        provisaoFeriasPct: 8.33,
        provisaoDecimoPct: 8.33,
        beneficiosMensais: 600,
        horasProdutivasMes: valores.horasProdutivasMes,
        vigenciaInicio: vigenciaBase,
        criadoPorId: gestor.id,
      },
    });
    CUSTOS[mecanico.id] = valores;
  }

  console.log(`Gerando ${DIAS_HISTORICO} dias de OS entregues...`);
  let totalCriadas = 0;
  for (let d = DIAS_HISTORICO; d >= 1; d -= 1) {
    const diaEntrega = diasAtras(d);
    const diaDaSemana = diaEntrega.getDay();
    if (diaDaSemana === 0) continue; // domingo fechado

    const quantidadeHoje = Math.random() < 0.12 ? 0 : inteiroEntre(1, diaDaSemana === 6 ? 2 : 4);
    for (let i = 0; i < quantidadeHoje; i += 1) {
      await criarOSEntregueHistorica(oficina.id, gestor.id, mecanicos, diaEntrega);
      totalCriadas += 1;
    }
  }

  console.log(`\nPronto: ${totalCriadas} OS históricas entregues nos últimos ${DIAS_HISTORICO} dias.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
