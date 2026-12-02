-- CreateEnum
CREATE TYPE "OrdemServicoStatus" AS ENUM ('ENTRADA', 'AGUARDANDO_DIAGNOSTICO', 'EM_DIAGNOSTICO', 'ORCAMENTO', 'AGUARDANDO_APROVACAO', 'APROVADO', 'AGUARDANDO_PECAS', 'EM_EXECUCAO', 'EM_TESTE', 'FINALIZADO', 'AGUARDANDO_RETIRADA', 'ENTREGUE');

-- CreateEnum
CREATE TYPE "OSMidiaTipo" AS ENUM ('FOTO_ENTRADA', 'VIDEO_ENTRADA', 'AUDIO_RECLAMACAO', 'ASSINATURA_ENTRADA', 'FOTO_AVARIA');

-- CreateEnum
CREATE TYPE "OSAvariaOrigem" AS ENUM ('CATALOGO', 'MANUAL');

-- CreateTable
CREATE TABLE "clientes" (
    "id" TEXT NOT NULL,
    "oficina_id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cpf_cnpj" TEXT,
    "telefone" TEXT,
    "email" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "veiculos" (
    "id" TEXT NOT NULL,
    "oficina_id" TEXT NOT NULL,
    "cliente_id" TEXT NOT NULL,
    "placa" TEXT NOT NULL,
    "marca" TEXT,
    "modelo" TEXT,
    "ano" INTEGER,
    "motorizacao" TEXT,
    "combustivel" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "veiculos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ordens_servico" (
    "id" TEXT NOT NULL,
    "oficina_id" TEXT NOT NULL,
    "numero" SERIAL NOT NULL,
    "cliente_id" TEXT NOT NULL,
    "veiculo_id" TEXT NOT NULL,
    "status" "OrdemServicoStatus" NOT NULL DEFAULT 'ENTRADA',
    "km_entrada" INTEGER,
    "combustivel_entrada" TEXT,
    "reclamacao_cliente" TEXT,
    "confirmada_em" TIMESTAMP(3),
    "criado_por_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ordens_servico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "os_avarias" (
    "id" TEXT NOT NULL,
    "ordem_servico_id" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "origem" "OSAvariaOrigem" NOT NULL DEFAULT 'MANUAL',
    "marcada" BOOLEAN NOT NULL DEFAULT false,
    "marcada_em" TIMESTAMP(3),
    "marcada_por_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "os_avarias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "os_midias" (
    "id" TEXT NOT NULL,
    "ordem_servico_id" TEXT NOT NULL,
    "os_avaria_id" TEXT,
    "tipo" "OSMidiaTipo" NOT NULL,
    "slot" TEXT,
    "url" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "tamanho_bytes" INTEGER NOT NULL,
    "duracao_segundos" INTEGER,
    "criado_por_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "os_midias_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "clientes_oficina_id_idx" ON "clientes"("oficina_id");

-- CreateIndex
CREATE INDEX "veiculos_cliente_id_idx" ON "veiculos"("cliente_id");

-- CreateIndex
CREATE UNIQUE INDEX "veiculos_oficina_id_placa_key" ON "veiculos"("oficina_id", "placa");

-- CreateIndex
CREATE INDEX "ordens_servico_oficina_id_status_idx" ON "ordens_servico"("oficina_id", "status");

-- CreateIndex
CREATE INDEX "ordens_servico_veiculo_id_idx" ON "ordens_servico"("veiculo_id");

-- CreateIndex
CREATE UNIQUE INDEX "ordens_servico_oficina_id_numero_key" ON "ordens_servico"("oficina_id", "numero");

-- CreateIndex
CREATE INDEX "os_avarias_ordem_servico_id_idx" ON "os_avarias"("ordem_servico_id");

-- CreateIndex
CREATE INDEX "os_midias_ordem_servico_id_idx" ON "os_midias"("ordem_servico_id");

-- CreateIndex
CREATE INDEX "os_midias_os_avaria_id_idx" ON "os_midias"("os_avaria_id");

-- CreateIndex
CREATE UNIQUE INDEX "os_midias_ordem_servico_id_tipo_slot_key" ON "os_midias"("ordem_servico_id", "tipo", "slot");

-- AddForeignKey
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_oficina_id_fkey" FOREIGN KEY ("oficina_id") REFERENCES "oficinas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "veiculos" ADD CONSTRAINT "veiculos_oficina_id_fkey" FOREIGN KEY ("oficina_id") REFERENCES "oficinas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "veiculos" ADD CONSTRAINT "veiculos_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordens_servico" ADD CONSTRAINT "ordens_servico_oficina_id_fkey" FOREIGN KEY ("oficina_id") REFERENCES "oficinas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordens_servico" ADD CONSTRAINT "ordens_servico_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordens_servico" ADD CONSTRAINT "ordens_servico_veiculo_id_fkey" FOREIGN KEY ("veiculo_id") REFERENCES "veiculos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordens_servico" ADD CONSTRAINT "ordens_servico_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_avarias" ADD CONSTRAINT "os_avarias_ordem_servico_id_fkey" FOREIGN KEY ("ordem_servico_id") REFERENCES "ordens_servico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_avarias" ADD CONSTRAINT "os_avarias_marcada_por_id_fkey" FOREIGN KEY ("marcada_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_midias" ADD CONSTRAINT "os_midias_ordem_servico_id_fkey" FOREIGN KEY ("ordem_servico_id") REFERENCES "ordens_servico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_midias" ADD CONSTRAINT "os_midias_os_avaria_id_fkey" FOREIGN KEY ("os_avaria_id") REFERENCES "os_avarias"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_midias" ADD CONSTRAINT "os_midias_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
