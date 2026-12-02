-- CreateEnum
CREATE TYPE "OSServicoStatus" AS ENUM ('PENDENTE', 'EM_ANDAMENTO', 'PAUSADO', 'CONCLUIDO');

-- CreateEnum
CREATE TYPE "OSServicoPrioridade" AS ENUM ('BAIXA', 'NORMAL', 'ALTA', 'URGENTE');

-- CreateEnum
CREATE TYPE "ApontamentoTempoTipo" AS ENUM ('PRODUTIVO', 'PARADO');

-- AlterTable
ALTER TABLE "ordens_servico" ADD COLUMN     "status_desde" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "os_historico" (
    "id" TEXT NOT NULL,
    "ordem_servico_id" TEXT NOT NULL,
    "status_anterior" "OrdemServicoStatus",
    "status_novo" "OrdemServicoStatus" NOT NULL,
    "alterado_por_id" TEXT,
    "observacao" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "os_historico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipos_servico" (
    "id" TEXT NOT NULL,
    "oficina_id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria" TEXT,
    "tempo_padrao_minutos" INTEGER,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tipos_servico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "os_servicos" (
    "id" TEXT NOT NULL,
    "ordem_servico_id" TEXT NOT NULL,
    "tipo_servico_id" TEXT,
    "descricao" TEXT NOT NULL,
    "tempo_previsto_minutos" INTEGER NOT NULL,
    "valor_cobrado" DECIMAL(10,2) NOT NULL,
    "status" "OSServicoStatus" NOT NULL DEFAULT 'PENDENTE',
    "criado_por_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "os_servicos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "os_servico_atribuicoes" (
    "id" TEXT NOT NULL,
    "os_servico_id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "atribuido_por_id" TEXT NOT NULL,
    "prioridade" "OSServicoPrioridade" NOT NULL DEFAULT 'NORMAL',
    "prazo" TIMESTAMP(3),
    "removido_em" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "os_servico_atribuicoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motivos_pausa" (
    "id" TEXT NOT NULL,
    "oficina_id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "motivos_pausa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "apontamentos_tempo" (
    "id" TEXT NOT NULL,
    "os_servico_id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "tipo" "ApontamentoTempoTipo" NOT NULL,
    "motivo_pausa_id" TEXT,
    "observacao" TEXT,
    "iniciado_em" TIMESTAMP(3) NOT NULL,
    "finalizado_em" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "apontamentos_tempo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "os_historico_ordem_servico_id_criado_em_idx" ON "os_historico"("ordem_servico_id", "criado_em");

-- CreateIndex
CREATE INDEX "tipos_servico_oficina_id_idx" ON "tipos_servico"("oficina_id");

-- CreateIndex
CREATE UNIQUE INDEX "tipos_servico_oficina_id_nome_key" ON "tipos_servico"("oficina_id", "nome");

-- CreateIndex
CREATE INDEX "os_servicos_ordem_servico_id_idx" ON "os_servicos"("ordem_servico_id");

-- CreateIndex
CREATE INDEX "os_servico_atribuicoes_os_servico_id_idx" ON "os_servico_atribuicoes"("os_servico_id");

-- CreateIndex
CREATE INDEX "os_servico_atribuicoes_usuario_id_removido_em_idx" ON "os_servico_atribuicoes"("usuario_id", "removido_em");

-- CreateIndex
CREATE UNIQUE INDEX "motivos_pausa_oficina_id_nome_key" ON "motivos_pausa"("oficina_id", "nome");

-- CreateIndex
CREATE INDEX "apontamentos_tempo_os_servico_id_iniciado_em_idx" ON "apontamentos_tempo"("os_servico_id", "iniciado_em");

-- CreateIndex
CREATE INDEX "apontamentos_tempo_usuario_id_finalizado_em_idx" ON "apontamentos_tempo"("usuario_id", "finalizado_em");

-- AddForeignKey
ALTER TABLE "os_historico" ADD CONSTRAINT "os_historico_ordem_servico_id_fkey" FOREIGN KEY ("ordem_servico_id") REFERENCES "ordens_servico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_historico" ADD CONSTRAINT "os_historico_alterado_por_id_fkey" FOREIGN KEY ("alterado_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_servico" ADD CONSTRAINT "tipos_servico_oficina_id_fkey" FOREIGN KEY ("oficina_id") REFERENCES "oficinas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_servicos" ADD CONSTRAINT "os_servicos_ordem_servico_id_fkey" FOREIGN KEY ("ordem_servico_id") REFERENCES "ordens_servico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_servicos" ADD CONSTRAINT "os_servicos_tipo_servico_id_fkey" FOREIGN KEY ("tipo_servico_id") REFERENCES "tipos_servico"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_servicos" ADD CONSTRAINT "os_servicos_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_servico_atribuicoes" ADD CONSTRAINT "os_servico_atribuicoes_os_servico_id_fkey" FOREIGN KEY ("os_servico_id") REFERENCES "os_servicos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_servico_atribuicoes" ADD CONSTRAINT "os_servico_atribuicoes_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_servico_atribuicoes" ADD CONSTRAINT "os_servico_atribuicoes_atribuido_por_id_fkey" FOREIGN KEY ("atribuido_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motivos_pausa" ADD CONSTRAINT "motivos_pausa_oficina_id_fkey" FOREIGN KEY ("oficina_id") REFERENCES "oficinas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apontamentos_tempo" ADD CONSTRAINT "apontamentos_tempo_os_servico_id_fkey" FOREIGN KEY ("os_servico_id") REFERENCES "os_servicos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apontamentos_tempo" ADD CONSTRAINT "apontamentos_tempo_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apontamentos_tempo" ADD CONSTRAINT "apontamentos_tempo_motivo_pausa_id_fkey" FOREIGN KEY ("motivo_pausa_id") REFERENCES "motivos_pausa"("id") ON DELETE SET NULL ON UPDATE CASCADE;
