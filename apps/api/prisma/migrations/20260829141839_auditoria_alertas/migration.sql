-- CreateEnum
CREATE TYPE "AlertaTipo" AS ENUM ('ENTRADA_VEICULO', 'ENTREGA', 'VEICULO_PARADO');

-- CreateEnum
CREATE TYPE "AuditoriaRegraTipo" AS ENUM ('PECA_MARGEM_ABAIXO_MINIMO', 'OS_MARGEM_GERAL_ABAIXO_MINIMO', 'DESVIO_HORAS_ACIMA_TOLERANCIA');

-- CreateEnum
CREATE TYPE "AuditoriaOcorrenciaStatus" AS ENUM ('PENDENTE', 'RESOLVIDA');

-- CreateTable
CREATE TABLE "alertas" (
    "id" TEXT NOT NULL,
    "oficina_id" TEXT NOT NULL,
    "tipo" "AlertaTipo" NOT NULL,
    "ordem_servico_id" TEXT,
    "mensagem" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lido_em" TIMESTAMP(3),

    CONSTRAINT "alertas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auditoria_ocorrencias" (
    "id" TEXT NOT NULL,
    "oficina_id" TEXT NOT NULL,
    "ordem_servico_id" TEXT NOT NULL,
    "tipo" "AuditoriaRegraTipo" NOT NULL,
    "descricao" TEXT NOT NULL,
    "impacto_valor" DECIMAL(10,2),
    "status" "AuditoriaOcorrenciaStatus" NOT NULL DEFAULT 'PENDENTE',
    "resolvido_por_id" TEXT,
    "resolvido_em" TIMESTAMP(3),
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auditoria_ocorrencias_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "alertas_oficina_id_lido_em_idx" ON "alertas"("oficina_id", "lido_em");

-- CreateIndex
CREATE INDEX "auditoria_ocorrencias_oficina_id_status_idx" ON "auditoria_ocorrencias"("oficina_id", "status");

-- CreateIndex
CREATE INDEX "auditoria_ocorrencias_ordem_servico_id_idx" ON "auditoria_ocorrencias"("ordem_servico_id");

-- AddForeignKey
ALTER TABLE "alertas" ADD CONSTRAINT "alertas_oficina_id_fkey" FOREIGN KEY ("oficina_id") REFERENCES "oficinas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alertas" ADD CONSTRAINT "alertas_ordem_servico_id_fkey" FOREIGN KEY ("ordem_servico_id") REFERENCES "ordens_servico"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auditoria_ocorrencias" ADD CONSTRAINT "auditoria_ocorrencias_oficina_id_fkey" FOREIGN KEY ("oficina_id") REFERENCES "oficinas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auditoria_ocorrencias" ADD CONSTRAINT "auditoria_ocorrencias_ordem_servico_id_fkey" FOREIGN KEY ("ordem_servico_id") REFERENCES "ordens_servico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auditoria_ocorrencias" ADD CONSTRAINT "auditoria_ocorrencias_resolvido_por_id_fkey" FOREIGN KEY ("resolvido_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
