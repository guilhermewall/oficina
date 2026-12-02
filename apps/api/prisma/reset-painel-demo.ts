/**
 * Limpa os dados transacionais de OS (mantendo oficina/usuários/clientes/
 * veículos intactos, pra não quebrar os caminhos de mídia fixos do
 * seed-demo-kanban.ts) — usar antes de rodar seed-demo-kanban.ts e
 * seed-historico-painel.ts de novo pra gerar um cenário "agora-relativo" limpo.
 *
 * Rodar com: npx ts-node prisma/reset-painel-demo.ts
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const oficina = await prisma.oficina.findUniqueOrThrow({ where: { cnpj: '00000000000100' } });
  const oficinaId = oficina.id;

  console.log('Limpando dados transacionais de OS da oficina demo...');

  await prisma.oSMensagemLeitura.deleteMany({ where: { ordemServico: { oficinaId } } });
  await prisma.oSMensagem.deleteMany({ where: { ordemServico: { oficinaId } } });
  await prisma.oSMidia.deleteMany({ where: { ordemServico: { oficinaId } } });
  await prisma.oSAvaria.deleteMany({ where: { ordemServico: { oficinaId } } });
  await prisma.oSHistorico.deleteMany({ where: { ordemServico: { oficinaId } } });
  await prisma.auditoriaOcorrencia.deleteMany({ where: { oficinaId } });
  await prisma.alerta.deleteMany({ where: { oficinaId } });
  await prisma.oSPecaCotacao.deleteMany({ where: { osPeca: { ordemServico: { oficinaId } } } });
  await prisma.oSPeca.deleteMany({ where: { ordemServico: { oficinaId } } });
  await prisma.apontamentoTempo.deleteMany({ where: { osServico: { ordemServico: { oficinaId } } } });
  await prisma.oSServicoAtribuicao.deleteMany({ where: { osServico: { ordemServico: { oficinaId } } } });
  await prisma.oSServico.deleteMany({ where: { ordemServico: { oficinaId } } });
  await prisma.oSDiagnostico.deleteMany({ where: { ordemServico: { oficinaId } } });
  const { count } = await prisma.ordemServico.deleteMany({ where: { oficinaId } });

  console.log(`Pronto: ${count} ordens de serviço removidas. Clientes, veículos, usuários e config preservados.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
