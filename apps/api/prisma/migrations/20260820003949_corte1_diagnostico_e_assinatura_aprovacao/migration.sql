-- AlterEnum
ALTER TYPE "OSMidiaTipo" ADD VALUE 'ASSINATURA_APROVACAO';

-- CreateTable
CREATE TABLE "os_diagnosticos" (
    "id" TEXT NOT NULL,
    "ordem_servico_id" TEXT NOT NULL,
    "mecanico_id" TEXT NOT NULL,
    "comentario" TEXT,
    "atribuido_por_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "os_diagnosticos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "os_diagnosticos_ordem_servico_id_key" ON "os_diagnosticos"("ordem_servico_id");

-- AddForeignKey
ALTER TABLE "os_diagnosticos" ADD CONSTRAINT "os_diagnosticos_ordem_servico_id_fkey" FOREIGN KEY ("ordem_servico_id") REFERENCES "ordens_servico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_diagnosticos" ADD CONSTRAINT "os_diagnosticos_mecanico_id_fkey" FOREIGN KEY ("mecanico_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_diagnosticos" ADD CONSTRAINT "os_diagnosticos_atribuido_por_id_fkey" FOREIGN KEY ("atribuido_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
