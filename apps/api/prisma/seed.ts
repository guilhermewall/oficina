import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SEED_PASSWORD = 'oficina123';

async function main() {
  const senhaHash = await bcrypt.hash(SEED_PASSWORD, 10);

  const oficina = await prisma.oficina.upsert({
    where: { cnpj: '00000000000100' },
    update: {},
    create: {
      nome: 'Oficina Demo',
      cnpj: '00000000000100',
      configuracao: {
        create: {
          margemMinimaPecasPct: 20,
          margemMinimaGeralPct: 30,
          toleranciaDesvioHorasPct: 15,
        },
      },
    },
  });

  const usuarios: Array<{ nome: string; email: string; role: Role }> = [
    { nome: 'Dono da Oficina', email: 'proprietario@oficina.dev', role: 'PROPRIETARIO' },
    { nome: 'Gestora Ana', email: 'gestor@oficina.dev', role: 'GESTOR' },
    { nome: 'Mecânico João', email: 'mecanico@oficina.dev', role: 'MECANICO' },
  ];

  const usuariosCriados = new Map<string, { id: string }>();
  for (const usuario of usuarios) {
    const criado = await prisma.usuario.upsert({
      where: { email: usuario.email },
      update: {},
      create: {
        ...usuario,
        senhaHash,
        oficinaId: oficina.id,
      },
    });
    usuariosCriados.set(usuario.email, criado);
  }

  const gestor = usuariosCriados.get('gestor@oficina.dev')!;

  const cliente = await prisma.cliente.upsert({
    where: { id: 'a1b2c3d4-e5f6-4a1b-8c2d-000000000001' },
    update: {},
    create: {
      id: 'a1b2c3d4-e5f6-4a1b-8c2d-000000000001',
      oficinaId: oficina.id,
      nome: 'Construtora Aldeia',
      telefone: '(11) 90000-0000',
    },
  });

  const veiculo = await prisma.veiculo.upsert({
    where: { oficinaId_placa: { oficinaId: oficina.id, placa: 'NPO8834' } },
    update: {},
    create: {
      oficinaId: oficina.id,
      clienteId: cliente.id,
      placa: 'NPO8834',
      marca: 'Toyota',
      modelo: 'Hilux 2.8 SRV',
      ano: 2020,
      motorizacao: '2.8',
      combustivel: 'Diesel',
    },
  });

  const osAnterioresExistentes = await prisma.ordemServico.count({ where: { veiculoId: veiculo.id } });
  if (osAnterioresExistentes === 0) {
    for (let i = 0; i < 3; i += 1) {
      await prisma.ordemServico.create({
        data: {
          oficinaId: oficina.id,
          clienteId: cliente.id,
          veiculoId: veiculo.id,
          criadoPorId: gestor.id,
          status: 'ENTREGUE',
          confirmadaEm: new Date(),
          kmEntrada: 70000 + i * 300,
          combustivelEntrada: '1/2 tanque',
          reclamacaoCliente: 'Revisão de rotina.',
        },
      });
    }
  }

  const motivosPausa = [
    'Aguardando peça',
    'Aguardando aprovação',
    'Aguardando ferramenta',
    'Aguardando terceiro',
    'Problema adicional identificado',
    'Direcionado a outro veículo',
    'Diagnóstico mais complexo que o previsto',
    'Outro',
  ];
  for (const nome of motivosPausa) {
    await prisma.motivoPausa.upsert({
      where: { oficinaId_nome: { oficinaId: oficina.id, nome } },
      update: {},
      create: { oficinaId: oficina.id, nome },
    });
  }

  console.log('Seed concluído. Usuários de teste (senha para todos: %s):', SEED_PASSWORD);
  usuarios.forEach((u) => console.log(`  - ${u.role}: ${u.email}`));
  console.log(`Veículo de demonstração: placa ${veiculo.placa} (${veiculo.marca} ${veiculo.modelo})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
