/**
 * Script avulso (não faz parte do `npm run seed`) pra popular o Kanban com pelo
 * menos duas OS de exemplo em cada status/família, incluindo dados de tempo/
 * mecânico/prioridade/diagnóstico/mídia, pra revisão visual dos cards. Todas
 * marcadas com prefixo "[DEMO]" na reclamação. Idempotente por veículo: rodar
 * de novo só cria o que ainda não existe (identificado pela placa), então é
 * seguro rodar depois de já ter dados de uma execução anterior.
 *
 * As mídias (fotos/vídeo/assinatura) são cópias de arquivos JÁ enviados de
 * verdade pelo celular durante os testes deste projeto (não são fabricadas) —
 * ver KITS_MIDIA_ENTRADA/KIT_APROVACAO_* abaixo.
 *
 * Rodar com: npx ts-node prisma/seed-demo-kanban.ts
 */
import { OSMidiaTipo, OSServicoPrioridade, OSServicoStatus, OrdemServicoStatus, PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { copyFile, mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const prisma = new PrismaClient();
const DEMO_MARCADOR = '[DEMO]';
const MINUTO_MS = 60 * 1000;
const UPLOADS_ROOT = join(process.cwd(), 'uploads');

function horasAtras(h: number): Date {
  return new Date(Date.now() - h * 60 * MINUTO_MS);
}
function minutosAtras(m: number): Date {
  return new Date(Date.now() - m * MINUTO_MS);
}

interface ApontamentoDemo {
  usuarioId: string;
  tipo: 'PRODUTIVO' | 'PARADO';
  inicioMinutosAtras: number;
  fimMinutosAtras: number | null;
}

interface ServicoDemo {
  descricao: string;
  tempoPrevistoMinutos: number;
  valorCobrado: number;
  status: OSServicoStatus;
  atribuidoA?: string;
  prioridade?: OSServicoPrioridade;
  apontamentos?: ApontamentoDemo[];
}

interface DiagnosticoDemo {
  mecanicoId: string;
  atribuidoPorId: string;
  comentario?: string;
}

/** Um arquivo JÁ existente em uploads/{oficinaId}/{origemOsId}/{arquivo}, copiado pra nova OS. */
interface MidiaFonteDemo {
  tipo: OSMidiaTipo;
  slot?: string;
  mimeType: string;
  origemOsId: string;
  arquivo: string;
}

interface OSDemo {
  status: OrdemServicoStatus;
  placa: string;
  marca: string;
  modelo: string;
  ano: number;
  clienteNome: string;
  reclamacao: string;
  statusDesdeHorasAtras: number;
  alteradoPorId: string;
  servico?: ServicoDemo;
  diagnostico?: DiagnosticoDemo;
  midias?: MidiaFonteDemo[];
  midiasCriadoPorId?: string;
}

async function resolverClienteVeiculo(oficinaId: string, clienteNome: string, placa: string, marca: string, modelo: string, ano: number) {
  const cliente =
    (await prisma.cliente.findFirst({ where: { oficinaId, nome: clienteNome } })) ??
    (await prisma.cliente.create({ data: { oficinaId, nome: clienteNome } }));

  const veiculo = await prisma.veiculo.upsert({
    where: { oficinaId_placa: { oficinaId, placa } },
    update: {},
    create: { oficinaId, clienteId: cliente.id, placa, marca, modelo, ano },
  });

  return { cliente, veiculo };
}

/** Copia arquivos de mídia já existentes (de OS reais testadas no celular) pra nova OS de demo. */
async function anexarMidiasDemo(oficinaId: string, ordemServicoId: string, criadoPorId: string, midias: MidiaFonteDemo[]) {
  const destinoDir = join(UPLOADS_ROOT, oficinaId, ordemServicoId);
  await mkdir(destinoDir, { recursive: true });

  for (const midia of midias) {
    const origemPath = join(UPLOADS_ROOT, oficinaId, midia.origemOsId, midia.arquivo);
    const extensao = midia.arquivo.split('.').pop();
    const nomeDestino = `${randomUUID()}-${(midia.slot ?? midia.tipo).toLowerCase()}.${extensao}`;
    const destinoPath = join(destinoDir, nomeDestino);

    await copyFile(origemPath, destinoPath);
    const info = await stat(destinoPath);

    await prisma.oSMidia.create({
      data: {
        ordemServicoId,
        tipo: midia.tipo,
        slot: midia.slot,
        url: `/uploads/${oficinaId}/${ordemServicoId}/${nomeDestino}`,
        mimeType: midia.mimeType,
        tamanhoBytes: info.size,
        criadoPorId,
      },
    });
  }
}

async function criarOSDemo(oficinaId: string, cfg: OSDemo) {
  const veiculoExistente = await prisma.veiculo.findUnique({ where: { oficinaId_placa: { oficinaId, placa: cfg.placa } } });
  if (veiculoExistente) {
    const jaTemOS = await prisma.ordemServico.findFirst({
      where: { veiculoId: veiculoExistente.id, reclamacaoCliente: { startsWith: DEMO_MARCADOR } },
    });
    if (jaTemOS) {
      console.log(`  - (já existe) ${cfg.status}: ${cfg.placa}`);
      return;
    }
  }

  const { cliente, veiculo } = await resolverClienteVeiculo(oficinaId, cfg.clienteNome, cfg.placa, cfg.marca, cfg.modelo, cfg.ano);
  const statusDesde = horasAtras(cfg.statusDesdeHorasAtras);

  const os = await prisma.ordemServico.create({
    data: {
      oficinaId,
      clienteId: cliente.id,
      veiculoId: veiculo.id,
      criadoPorId: cfg.alteradoPorId,
      status: cfg.status,
      statusDesde,
      confirmadaEm: statusDesde,
      reclamacaoCliente: `${DEMO_MARCADOR} ${cfg.reclamacao}`,
    },
  });

  await prisma.oSHistorico.create({
    data: {
      ordemServicoId: os.id,
      statusAnterior: null,
      statusNovo: cfg.status,
      alteradoPorId: cfg.alteradoPorId,
      criadoEm: statusDesde,
    },
  });

  if (cfg.diagnostico) {
    await prisma.oSDiagnostico.create({
      data: {
        ordemServicoId: os.id,
        mecanicoId: cfg.diagnostico.mecanicoId,
        atribuidoPorId: cfg.diagnostico.atribuidoPorId,
        comentario: cfg.diagnostico.comentario,
      },
    });
  }

  if (cfg.midias?.length) {
    await anexarMidiasDemo(oficinaId, os.id, cfg.midiasCriadoPorId ?? cfg.alteradoPorId, cfg.midias);
  }

  if (cfg.servico) {
    const servico = await prisma.oSServico.create({
      data: {
        ordemServicoId: os.id,
        descricao: cfg.servico.descricao,
        tempoPrevistoMinutos: cfg.servico.tempoPrevistoMinutos,
        valorCobrado: cfg.servico.valorCobrado,
        status: cfg.servico.status,
        criadoPorId: cfg.alteradoPorId,
      },
    });

    if (cfg.servico.atribuidoA) {
      await prisma.oSServicoAtribuicao.create({
        data: {
          osServicoId: servico.id,
          usuarioId: cfg.servico.atribuidoA,
          atribuidoPorId: cfg.alteradoPorId,
          prioridade: cfg.servico.prioridade ?? 'NORMAL',
        },
      });
    }

    for (const apontamento of cfg.servico.apontamentos ?? []) {
      await prisma.apontamentoTempo.create({
        data: {
          osServicoId: servico.id,
          usuarioId: apontamento.usuarioId,
          tipo: apontamento.tipo,
          iniciadoEm: minutosAtras(apontamento.inicioMinutosAtras),
          finalizadoEm: apontamento.fimMinutosAtras !== null ? minutosAtras(apontamento.fimMinutosAtras) : null,
        },
      });
    }
  }

  console.log(`  - ${cfg.status}: OS #${os.numero} · ${cfg.placa} · ${cfg.clienteNome}`);
}

/** Enriquece uma OS de demo já existente com um diagnóstico (upsert — seguro repetir). */
async function garantirDiagnostico(placa: string, oficinaId: string, diagnostico: DiagnosticoDemo) {
  const veiculo = await prisma.veiculo.findUnique({ where: { oficinaId_placa: { oficinaId, placa } } });
  if (!veiculo) return;
  const os = await prisma.ordemServico.findFirst({ where: { veiculoId: veiculo.id, reclamacaoCliente: { startsWith: DEMO_MARCADOR } } });
  if (!os) return;

  await prisma.oSDiagnostico.upsert({
    where: { ordemServicoId: os.id },
    update: {},
    create: {
      ordemServicoId: os.id,
      mecanicoId: diagnostico.mecanicoId,
      atribuidoPorId: diagnostico.atribuidoPorId,
      comentario: diagnostico.comentario,
    },
  });
}

async function main() {
  const oficina = await prisma.oficina.findUniqueOrThrow({ where: { cnpj: '00000000000100' } });
  const gestor = await prisma.usuario.findUniqueOrThrow({ where: { email: 'gestor@oficina.dev' } });
  const proprietario = await prisma.usuario.findUniqueOrThrow({ where: { email: 'proprietario@oficina.dev' } });
  const joao = await prisma.usuario.findUniqueOrThrow({ where: { email: 'mecanico@oficina.dev' } });

  const senhaHash = await bcrypt.hash('oficina123', 10);
  const eduardo = await prisma.usuario.upsert({
    where: { email: 'eduardo@oficina.dev' },
    update: {},
    create: { oficinaId: oficina.id, nome: 'Eduardo Vieira', email: 'eduardo@oficina.dev', senhaHash, role: Role.MECANICO },
  });
  const jonas = await prisma.usuario.upsert({
    where: { email: 'jonas@oficina.dev' },
    update: {},
    create: { oficinaId: oficina.id, nome: 'Jonas Cardoso', email: 'jonas@oficina.dev', senhaHash, role: Role.MECANICO },
  });

  // Kits de mídia real (fotos/vídeo/assinatura já enviados por testes reais no celular),
  // um kit por OS de origem — reaproveitados aqui só como CÓPIA de arquivo, não referência.
  const KIT_ENTRADA_A: MidiaFonteDemo[] = [
    { tipo: 'ASSINATURA_ENTRADA', mimeType: 'image/png', origemOsId: '4a369cee-ccdf-4679-ba2a-810563c6d0b5', arquivo: '134bd609-50f9-4bd7-a969-8b93bf03a462-assinatura_entrada.png' },
    { tipo: 'VIDEO_ENTRADA', mimeType: 'video/mp4', origemOsId: '4a369cee-ccdf-4679-ba2a-810563c6d0b5', arquivo: '177738a9-f36c-40a2-af74-12be36c1c8f0-video_entrada.mp4' },
    { tipo: 'FOTO_ENTRADA', slot: 'FRENTE', mimeType: 'image/jpeg', origemOsId: '4a369cee-ccdf-4679-ba2a-810563c6d0b5', arquivo: '5d708ebb-6fbe-4d08-8b48-338f65344b12-frente.jpg' },
    { tipo: 'FOTO_ENTRADA', slot: 'TRASEIRA', mimeType: 'image/jpeg', origemOsId: '4a369cee-ccdf-4679-ba2a-810563c6d0b5', arquivo: '84dbba85-89c0-4289-bb51-1e53c03549ba-traseira.jpg' },
  ];
  const KIT_ENTRADA_B: MidiaFonteDemo[] = [
    { tipo: 'ASSINATURA_ENTRADA', mimeType: 'image/png', origemOsId: '7a91a0b6-6374-4426-a401-6735dfb9cb42', arquivo: '30b2f73c-d851-45ea-a0cb-e88f8c291752-assinatura_entrada.png' },
    { tipo: 'VIDEO_ENTRADA', mimeType: 'video/quicktime', origemOsId: '7a91a0b6-6374-4426-a401-6735dfb9cb42', arquivo: '0accc5f9-0b20-469b-957a-bbfd742ca5cc-video_entrada.mov' },
    { tipo: 'FOTO_ENTRADA', slot: 'FRENTE', mimeType: 'image/jpeg', origemOsId: '7a91a0b6-6374-4426-a401-6735dfb9cb42', arquivo: '7aaa23fe-7150-406c-a969-aac48628e976-frente.jpg' },
    { tipo: 'FOTO_ENTRADA', slot: 'MOTOR', mimeType: 'image/jpeg', origemOsId: '7a91a0b6-6374-4426-a401-6735dfb9cb42', arquivo: 'b53b71a0-5624-4286-a770-ab0335f5408c-motor.jpg' },
  ];
  const KIT_ENTRADA_C: MidiaFonteDemo[] = [
    { tipo: 'ASSINATURA_ENTRADA', mimeType: 'image/png', origemOsId: 'b8b178a4-1745-4886-b7f4-57a20bcae24d', arquivo: '1386ffea-413c-4fcf-abbe-7d7d17c89db3-assinatura_entrada.png' },
    { tipo: 'VIDEO_ENTRADA', mimeType: 'video/quicktime', origemOsId: 'b8b178a4-1745-4886-b7f4-57a20bcae24d', arquivo: 'b71794d9-2959-4e77-b675-b7c6c4b9bfda-video_entrada.mov' },
    { tipo: 'FOTO_ENTRADA', slot: 'FRENTE', mimeType: 'image/jpeg', origemOsId: 'b8b178a4-1745-4886-b7f4-57a20bcae24d', arquivo: 'a7bf2256-190d-4585-83f7-461f89a5dc9c-frente.jpg' },
    { tipo: 'FOTO_AVARIA', mimeType: 'image/jpeg', origemOsId: 'b8b178a4-1745-4886-b7f4-57a20bcae24d', arquivo: 'fef35203-da2b-47a1-9721-52839c337a7b-foto_avaria.jpg' },
  ];
  const KIT_APROVACAO_1: MidiaFonteDemo[] = [
    { tipo: 'ASSINATURA_APROVACAO', mimeType: 'image/png', origemOsId: '998d9ae1-2394-4e5a-bd13-b97c9d43cabe', arquivo: '1b531b7a-24a4-4f0f-857f-371530969249-assinatura_aprovacao.png' },
  ];
  const KIT_APROVACAO_2: MidiaFonteDemo[] = [
    { tipo: 'ASSINATURA_APROVACAO', mimeType: 'image/png', origemOsId: 'dcb26384-d69c-4bb3-9737-ed23bdc7ffc1', arquivo: 'd23c841f-b370-46a8-93c4-3640da8d2aab-assinatura_aprovacao.png' },
  ];

  console.log('Criando OS de demonstração (pelo menos 2 por status do Kanban)...');

  const ordens: OSDemo[] = [
    {
      status: 'ENTRADA',
      placa: 'QAB1122',
      marca: 'Honda',
      modelo: 'Civic',
      ano: 2019,
      clienteNome: 'Marcos Ferreira',
      reclamacao: 'Barulho na suspensão dianteira',
      statusDesdeHorasAtras: 0.3,
      alteradoPorId: gestor.id,
    },
    {
      status: 'ENTRADA',
      placa: 'XYZ1111',
      marca: 'Toyota',
      modelo: 'Corolla',
      ano: 2022,
      clienteNome: 'Simone Cardoso',
      reclamacao: 'Cheiro de queimado ao ligar',
      statusDesdeHorasAtras: 0.1,
      alteradoPorId: gestor.id,
      midias: KIT_ENTRADA_A,
    },
    {
      // As duas OS "originais" (QAB1122, RTY3344, PLK7788) migraram de status ao
      // longo dos testes de transição feitos nesta sessão — estas três garantem
      // que ENTRADA/AGUARDANDO_DIAGNOSTICO/ORCAMENTO continuem com pelo menos 2.
      status: 'ENTRADA',
      placa: 'EFG1212',
      marca: 'Chevrolet',
      modelo: 'Onix Plus',
      ano: 2021,
      clienteNome: 'Henrique Diniz',
      reclamacao: 'Freio fazendo barulho ao parar',
      statusDesdeHorasAtras: 0.2,
      alteradoPorId: gestor.id,
    },
    {
      status: 'AGUARDANDO_DIAGNOSTICO',
      placa: 'RTY3344',
      marca: 'Volkswagen',
      modelo: 'Gol',
      ano: 2017,
      clienteNome: 'Patrícia Souza',
      reclamacao: 'Não pega na primeira tentativa',
      statusDesdeHorasAtras: 2,
      alteradoPorId: gestor.id,
    },
    {
      status: 'AGUARDANDO_DIAGNOSTICO',
      placa: 'ABC2222',
      marca: 'Hyundai',
      modelo: 'Creta',
      ano: 2021,
      clienteNome: 'Renato Xavier',
      reclamacao: 'Pisca-alerta não desliga sozinho',
      statusDesdeHorasAtras: 1.2,
      alteradoPorId: gestor.id,
      midias: KIT_ENTRADA_B,
    },
    {
      status: 'AGUARDANDO_DIAGNOSTICO',
      placa: 'HIJ3434',
      marca: 'Fiat',
      modelo: 'Mobi',
      ano: 2020,
      clienteNome: 'Débora Aquino',
      reclamacao: 'Motor de partida demora a engatar',
      statusDesdeHorasAtras: 1.8,
      alteradoPorId: gestor.id,
    },
    {
      status: 'EM_DIAGNOSTICO',
      placa: 'UIO5566',
      marca: 'Fiat',
      modelo: 'Argo',
      ano: 2021,
      clienteNome: 'Bruno Lima',
      reclamacao: 'Luz de injeção acesa no painel',
      statusDesdeHorasAtras: 5,
      alteradoPorId: joao.id,
      diagnostico: {
        mecanicoId: eduardo.id,
        atribuidoPorId: gestor.id,
        comentario: 'Sensor de oxigênio com leitura fora da faixa — recomendo substituição.',
      },
    },
    {
      status: 'EM_DIAGNOSTICO',
      placa: 'DEF3333',
      marca: 'Nissan',
      modelo: 'Kicks',
      ano: 2020,
      clienteNome: 'Vanessa Prado',
      reclamacao: 'Ruído metálico ao frear',
      statusDesdeHorasAtras: 3,
      alteradoPorId: gestor.id,
      diagnostico: { mecanicoId: jonas.id, atribuidoPorId: gestor.id }, // atribuído, aguardando parecer
      midias: KIT_ENTRADA_C,
    },
    {
      status: 'ORCAMENTO',
      placa: 'PLK7788',
      marca: 'Renault',
      modelo: 'Kwid',
      ano: 2020,
      clienteNome: 'Camila Rocha',
      reclamacao: 'Ar condicionado não gela',
      statusDesdeHorasAtras: 24,
      alteradoPorId: gestor.id,
    },
    {
      status: 'ORCAMENTO',
      placa: 'GHI4444',
      marca: 'Ford',
      modelo: 'Ka',
      ano: 2018,
      clienteNome: 'Leandro Matos',
      reclamacao: 'Trepidação no volante em curva',
      statusDesdeHorasAtras: 18,
      alteradoPorId: gestor.id,
      diagnostico: { mecanicoId: jonas.id, atribuidoPorId: gestor.id, comentario: 'Terminais de direção com folga — orçar troca.' },
    },
    {
      status: 'ORCAMENTO',
      placa: 'KLM5656',
      marca: 'Hyundai',
      modelo: 'HB20S',
      ano: 2019,
      clienteNome: 'Wesley Barbosa',
      reclamacao: 'Consumo de combustível acima do normal',
      statusDesdeHorasAtras: 12,
      alteradoPorId: gestor.id,
      diagnostico: { mecanicoId: eduardo.id, atribuidoPorId: gestor.id, comentario: 'Bicos injetores sujos — orçar limpeza.' },
    },
    {
      status: 'AGUARDANDO_APROVACAO',
      placa: 'MNB9900',
      marca: 'Hyundai',
      modelo: 'HB20',
      ano: 2022,
      clienteNome: 'Felipe Torres',
      reclamacao: 'Revisão dos 40 mil km',
      statusDesdeHorasAtras: 3,
      alteradoPorId: gestor.id,
      servico: {
        descricao: 'Troca de correia dentada',
        tempoPrevistoMinutos: 180,
        valorCobrado: 850,
        status: 'PENDENTE',
        atribuidoA: joao.id,
        prioridade: 'ALTA',
      },
    },
    {
      status: 'AGUARDANDO_APROVACAO',
      placa: 'JKL5555',
      marca: 'Peugeot',
      modelo: '208',
      ano: 2021,
      clienteNome: 'Aline Bezerra',
      reclamacao: 'Painel apresentando falha intermitente',
      statusDesdeHorasAtras: 2.5,
      alteradoPorId: gestor.id,
      diagnostico: { mecanicoId: eduardo.id, atribuidoPorId: gestor.id, comentario: 'Módulo do painel precisa reprogramação.' },
      servico: {
        descricao: 'Reprogramação do módulo do painel',
        tempoPrevistoMinutos: 90,
        valorCobrado: 300,
        status: 'PENDENTE',
        atribuidoA: eduardo.id,
        prioridade: 'NORMAL',
      },
    },
    {
      status: 'APROVADO',
      placa: 'ZXC1234',
      marca: 'Chevrolet',
      modelo: 'Onix',
      ano: 2023,
      clienteNome: 'Larissa Melo',
      reclamacao: 'Barulho no câmbio ao trocar marcha',
      statusDesdeHorasAtras: 0.5,
      alteradoPorId: gestor.id,
      servico: { descricao: 'Revisão de câmbio', tempoPrevistoMinutos: 120, valorCobrado: 400, status: 'PENDENTE' },
    },
    {
      status: 'APROVADO',
      placa: 'MNO6666',
      marca: 'Kia',
      modelo: 'Sportage',
      ano: 2022,
      clienteNome: 'Rodrigo Assis',
      reclamacao: 'Ar condicionado com cheiro de mofo',
      statusDesdeHorasAtras: 1,
      alteradoPorId: gestor.id,
      diagnostico: { mecanicoId: jonas.id, atribuidoPorId: gestor.id, comentario: 'Filtro de cabine saturado — higienização do sistema.' },
      midias: KIT_APROVACAO_1,
      servico: {
        descricao: 'Higienização do ar condicionado',
        tempoPrevistoMinutos: 60,
        valorCobrado: 220,
        status: 'PENDENTE',
        atribuidoA: jonas.id,
        prioridade: 'NORMAL',
      },
    },
    {
      status: 'AGUARDANDO_PECAS',
      placa: 'VBN5678',
      marca: 'Jeep',
      modelo: 'Renegade',
      ano: 2021,
      clienteNome: 'Diego Alves',
      reclamacao: 'Vazamento de óleo no motor',
      statusDesdeHorasAtras: 6,
      alteradoPorId: gestor.id,
      servico: {
        descricao: 'Troca do retentor traseiro',
        tempoPrevistoMinutos: 90,
        valorCobrado: 350,
        status: 'PENDENTE',
        atribuidoA: eduardo.id,
        prioridade: 'URGENTE',
      },
    },
    {
      status: 'AGUARDANDO_PECAS',
      placa: 'PQR7777',
      marca: 'Citroën',
      modelo: 'C4 Cactus',
      ano: 2019,
      clienteNome: 'Juliana Freitas',
      reclamacao: 'Vidro elétrico traseiro não sobe',
      statusDesdeHorasAtras: 8,
      alteradoPorId: gestor.id,
      diagnostico: { mecanicoId: eduardo.id, atribuidoPorId: gestor.id, comentario: 'Motor do vidro elétrico queimado — peça sob encomenda.' },
      midias: KIT_APROVACAO_2,
      servico: {
        descricao: 'Troca do motor do vidro elétrico',
        tempoPrevistoMinutos: 70,
        valorCobrado: 260,
        status: 'PENDENTE',
        atribuidoA: eduardo.id,
        prioridade: 'NORMAL',
      },
    },
    {
      // Mesmo veículo/cliente já seedados na Fase 2a — cria uma nova passagem em execução, atrasada.
      status: 'EM_EXECUCAO',
      placa: 'NPO8834',
      marca: 'Toyota',
      modelo: 'Hilux 2.8 SRV',
      ano: 2020,
      clienteNome: 'Construtora Aldeia',
      reclamacao: 'Amortecedores dianteiros gastos',
      statusDesdeHorasAtras: 5.5,
      alteradoPorId: joao.id,
      servico: {
        descricao: 'Troca de amortecedores dianteiros',
        tempoPrevistoMinutos: 240,
        valorCobrado: 680,
        status: 'EM_ANDAMENTO',
        atribuidoA: eduardo.id,
        prioridade: 'NORMAL',
        apontamentos: [{ usuarioId: eduardo.id, tipo: 'PRODUTIVO', inicioMinutosAtras: 312, fimMinutosAtras: null }],
      },
    },
    {
      status: 'EM_EXECUCAO',
      placa: 'RDF1207',
      marca: 'Honda',
      modelo: 'Fit 1.5',
      ano: 2019,
      clienteNome: 'Tereza Vilanova',
      reclamacao: 'Pastilhas de freio gastas',
      statusDesdeHorasAtras: 0.83,
      alteradoPorId: jonas.id,
      servico: {
        descricao: 'Troca de pastilhas de freio',
        tempoPrevistoMinutos: 180,
        valorCobrado: 320,
        status: 'EM_ANDAMENTO',
        atribuidoA: jonas.id,
        prioridade: 'NORMAL',
        apontamentos: [{ usuarioId: jonas.id, tipo: 'PRODUTIVO', inicioMinutosAtras: 42, fimMinutosAtras: null }],
      },
    },
    {
      status: 'EM_TESTE',
      placa: 'FTR2468',
      marca: 'Fiat',
      modelo: 'Toro',
      ano: 2022,
      clienteNome: 'Rafael Nunes',
      reclamacao: 'Vibração no volante em alta velocidade',
      statusDesdeHorasAtras: 1.5,
      alteradoPorId: joao.id,
      servico: {
        descricao: 'Alinhamento e balanceamento',
        tempoPrevistoMinutos: 90,
        valorCobrado: 180,
        status: 'CONCLUIDO',
        atribuidoA: joao.id,
        prioridade: 'NORMAL',
        apontamentos: [{ usuarioId: joao.id, tipo: 'PRODUTIVO', inicioMinutosAtras: 180, fimMinutosAtras: 90 }],
      },
    },
    {
      status: 'EM_TESTE',
      placa: 'STU8888',
      marca: 'Volkswagen',
      modelo: 'T-Cross',
      ano: 2023,
      clienteNome: 'Priscila Nogueira',
      reclamacao: 'Barulho na suspensão traseira em lombada',
      statusDesdeHorasAtras: 2,
      alteradoPorId: jonas.id,
      diagnostico: { mecanicoId: jonas.id, atribuidoPorId: gestor.id, comentario: 'Buchas da suspensão traseira desgastadas.' },
      servico: {
        descricao: 'Troca de buchas da suspensão traseira',
        tempoPrevistoMinutos: 150,
        valorCobrado: 410,
        status: 'CONCLUIDO',
        atribuidoA: jonas.id,
        prioridade: 'NORMAL',
        apontamentos: [{ usuarioId: jonas.id, tipo: 'PRODUTIVO', inicioMinutosAtras: 220, fimMinutosAtras: 70 }],
      },
    },
    {
      status: 'FINALIZADO',
      placa: 'GHT1357',
      marca: 'Chevrolet',
      modelo: 'Tracker',
      ano: 2023,
      clienteNome: 'Marina Costa',
      reclamacao: 'Revisão geral programada',
      statusDesdeHorasAtras: 23,
      alteradoPorId: gestor.id,
      servico: {
        descricao: 'Revisão geral',
        tempoPrevistoMinutos: 150,
        valorCobrado: 520,
        status: 'CONCLUIDO',
        atribuidoA: eduardo.id,
        prioridade: 'NORMAL',
        apontamentos: [{ usuarioId: eduardo.id, tipo: 'PRODUTIVO', inicioMinutosAtras: 1640, fimMinutosAtras: 1440 }],
      },
    },
    {
      status: 'FINALIZADO',
      placa: 'VWX9999',
      marca: 'Honda',
      modelo: 'HR-V',
      ano: 2022,
      clienteNome: 'Gustavo Pires',
      reclamacao: 'Cheiro de combustível dentro do carro',
      statusDesdeHorasAtras: 20,
      alteradoPorId: gestor.id,
      diagnostico: { mecanicoId: eduardo.id, atribuidoPorId: gestor.id, comentario: 'Mangueira do tanque ressecada — substituída.' },
      servico: {
        descricao: 'Troca de mangueira do tanque',
        tempoPrevistoMinutos: 100,
        valorCobrado: 280,
        status: 'CONCLUIDO',
        atribuidoA: eduardo.id,
        prioridade: 'NORMAL',
        apontamentos: [{ usuarioId: eduardo.id, tipo: 'PRODUTIVO', inicioMinutosAtras: 1300, fimMinutosAtras: 1150 }],
      },
    },
    {
      status: 'AGUARDANDO_RETIRADA',
      placa: 'JKL2468',
      marca: 'Volkswagen',
      modelo: 'Nivus',
      ano: 2023,
      clienteNome: 'Otávio Prado',
      reclamacao: 'Bateria não segura carga',
      statusDesdeHorasAtras: 4,
      alteradoPorId: gestor.id,
      servico: {
        descricao: 'Troca de bateria',
        tempoPrevistoMinutos: 40,
        valorCobrado: 95,
        status: 'CONCLUIDO',
        atribuidoA: jonas.id,
        prioridade: 'NORMAL',
        apontamentos: [{ usuarioId: jonas.id, tipo: 'PRODUTIVO', inicioMinutosAtras: 280, fimMinutosAtras: 245 }],
      },
    },
    {
      status: 'AGUARDANDO_RETIRADA',
      placa: 'YZA0001',
      marca: 'Fiat',
      modelo: 'Strada',
      ano: 2021,
      clienteNome: 'Cristiane Lopes',
      reclamacao: 'Barulho na embreagem ao engatar',
      statusDesdeHorasAtras: 3,
      alteradoPorId: gestor.id,
      diagnostico: { mecanicoId: joao.id, atribuidoPorId: gestor.id, comentario: 'Kit de embreagem desgastado — substituído.' },
      servico: {
        descricao: 'Troca do kit de embreagem',
        tempoPrevistoMinutos: 300,
        valorCobrado: 950,
        status: 'CONCLUIDO',
        atribuidoA: joao.id,
        prioridade: 'ALTA',
        apontamentos: [{ usuarioId: joao.id, tipo: 'PRODUTIVO', inicioMinutosAtras: 400, fimMinutosAtras: 100 }],
      },
    },
    {
      status: 'ENTREGUE',
      placa: 'QWE9876',
      marca: 'Fiat',
      modelo: 'Pulse',
      ano: 2023,
      clienteNome: 'Beatriz Andrade',
      reclamacao: 'Diagnóstico de falha elétrica intermitente',
      statusDesdeHorasAtras: 48,
      alteradoPorId: proprietario.id,
      servico: {
        descricao: 'Diagnóstico elétrico completo',
        tempoPrevistoMinutos: 100,
        valorCobrado: 250,
        status: 'CONCLUIDO',
        atribuidoA: joao.id,
        prioridade: 'NORMAL',
        apontamentos: [{ usuarioId: joao.id, tipo: 'PRODUTIVO', inicioMinutosAtras: 2980, fimMinutosAtras: 2885 }],
      },
    },
    {
      status: 'ENTREGUE',
      placa: 'BCD0002',
      marca: 'Renault',
      modelo: 'Duster',
      ano: 2020,
      clienteNome: 'Fábio Teixeira',
      reclamacao: 'Revisão dos 60 mil km',
      statusDesdeHorasAtras: 36,
      alteradoPorId: proprietario.id,
      diagnostico: { mecanicoId: jonas.id, atribuidoPorId: gestor.id, comentario: 'Sem irregularidades — revisão de rotina.' },
      midias: KIT_APROVACAO_1,
      servico: {
        descricao: 'Revisão dos 60 mil km',
        tempoPrevistoMinutos: 200,
        valorCobrado: 600,
        status: 'CONCLUIDO',
        atribuidoA: jonas.id,
        prioridade: 'NORMAL',
        apontamentos: [{ usuarioId: jonas.id, tipo: 'PRODUTIVO', inicioMinutosAtras: 2300, fimMinutosAtras: 2100 }],
      },
    },
  ];

  for (const cfg of ordens) {
    await criarOSDemo(oficina.id, cfg);
  }

  // Enriquece a OS de demo original (já existia antes deste script ganhar diagnóstico/mídia)
  // com um diagnóstico concluído — dá variedade junto com o DEF3333 (atribuído, sem parecer ainda).
  await garantirDiagnostico('UIO5566', oficina.id, {
    mecanicoId: eduardo.id,
    atribuidoPorId: gestor.id,
    comentario: 'Sensor de oxigênio com leitura fora da faixa — recomendo substituição.',
  });

  console.log(`\nPronto (2 mecânicos extras: eduardo@oficina.dev, jonas@oficina.dev — senha oficina123).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
