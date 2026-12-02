/**
 * Complementa seed-demo-kanban.ts com ocorrências de auditoria financeira
 * "agora-relativas" (pendentes e resolvidas) e a meta de faturamento mensal —
 * nenhum dos dois seeds de OS cria isso sozinho, porque inserem direto no
 * banco sem passar pelo AuditoriaFinanceiraService da aplicação.
 *
 * Rodar DEPOIS de seed-demo-kanban.ts, com: npx ts-node prisma/seed-auditoria-extra.ts
 */
import { AuditoriaRegraTipo, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const DIA_MS = 24 * 60 * 60 * 1000;
function diasAtras(n: number): Date {
  return new Date(Date.now() - n * DIA_MS);
}

async function osIdPorPlaca(oficinaId: string, placa: string): Promise<string> {
  const veiculo = await prisma.veiculo.findUniqueOrThrow({ where: { oficinaId_placa: { oficinaId, placa } } });
  const os = await prisma.ordemServico.findFirstOrThrow({ where: { veiculoId: veiculo.id }, orderBy: { createdAt: 'desc' } });
  return os.id;
}

async function main() {
  const oficina = await prisma.oficina.findUniqueOrThrow({ where: { cnpj: '00000000000100' } });
  const gestor = await prisma.usuario.findUniqueOrThrow({ where: { email: 'gestor@oficina.dev' } });

  await prisma.oficinaConfiguracao.update({
    where: { oficinaId: oficina.id },
    data: { metaFaturamentoMensal: 28000 },
  });
  console.log('Meta de faturamento mensal definida: R$ 28.000');

  const pendentes: Array<{ placa: string; tipo: AuditoriaRegraTipo; descricao: string; impactoValor: number; diasAtras: number }> = [
    {
      placa: 'VBN5678',
      tipo: 'PECA_MARGEM_ABAIXO_MINIMO',
      descricao: 'Peça "Retentor traseiro" vendida com margem de 8.2%, abaixo do mínimo de 20%',
      impactoValor: 94,
      diasAtras: 2,
    },
    {
      placa: 'NPO8834',
      tipo: 'DESVIO_HORAS_ACIMA_TOLERANCIA',
      descricao: 'Serviço "Troca de amortecedores dianteiros" levou 32% a mais que o previsto (tolerância: 15%)',
      impactoValor: 0,
      diasAtras: 1,
    },
    {
      placa: 'PQR7777',
      tipo: 'OS_MARGEM_GERAL_ABAIXO_MINIMO',
      descricao: 'OS fechada com margem de 11.4%, abaixo do mínimo de 30%',
      impactoValor: 62,
      diasAtras: 3,
    },
  ];

  for (const p of pendentes) {
    const ordemServicoId = await osIdPorPlaca(oficina.id, p.placa);
    await prisma.auditoriaOcorrencia.create({
      data: {
        oficinaId: oficina.id,
        ordemServicoId,
        tipo: p.tipo,
        descricao: p.descricao,
        impactoValor: p.impactoValor,
        criadoEm: diasAtras(p.diasAtras),
      },
    });
  }
  console.log(`${pendentes.length} ocorrências pendentes criadas.`);

  const resolvidas: Array<{ placa: string; tipo: AuditoriaRegraTipo; descricao: string; impactoValor: number; criadoDiasAtras: number; resolvidoDiasAtras: number }> = [
    {
      placa: 'RDF1207',
      tipo: 'PECA_MARGEM_ABAIXO_MINIMO',
      descricao: 'Peça "Pastilha de freio" vendida com margem de 9%, abaixo do mínimo de 20%',
      impactoValor: 48,
      criadoDiasAtras: 5,
      resolvidoDiasAtras: 0,
    },
    {
      placa: 'MNB9900',
      tipo: 'DESVIO_HORAS_ACIMA_TOLERANCIA',
      descricao: 'Serviço "Troca de correia dentada" levou 22% a mais que o previsto (tolerância: 15%)',
      impactoValor: 0,
      criadoDiasAtras: 4,
      resolvidoDiasAtras: 1,
    },
  ];

  for (const r of resolvidas) {
    const ordemServicoId = await osIdPorPlaca(oficina.id, r.placa);
    await prisma.auditoriaOcorrencia.create({
      data: {
        oficinaId: oficina.id,
        ordemServicoId,
        tipo: r.tipo,
        descricao: r.descricao,
        impactoValor: r.impactoValor,
        criadoEm: diasAtras(r.criadoDiasAtras),
        status: 'RESOLVIDA',
        resolvidoPorId: gestor.id,
        resolvidoEm: diasAtras(r.resolvidoDiasAtras),
      },
    });
  }
  console.log(`${resolvidas.length} ocorrências resolvidas criadas.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
