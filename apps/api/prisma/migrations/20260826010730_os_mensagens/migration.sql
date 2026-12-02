-- CreateEnum
CREATE TYPE "OSMensagemTipo" AS ENUM ('TEXTO', 'FOTO');

-- CreateTable
CREATE TABLE "os_mensagens" (
    "id" TEXT NOT NULL,
    "ordem_servico_id" TEXT NOT NULL,
    "autor_id" TEXT NOT NULL,
    "tipo" "OSMensagemTipo" NOT NULL DEFAULT 'TEXTO',
    "conteudo" TEXT,
    "url" TEXT,
    "mime_type" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "os_mensagens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "os_mensagens_ordem_servico_id_created_at_idx" ON "os_mensagens"("ordem_servico_id", "created_at");

-- AddForeignKey
ALTER TABLE "os_mensagens" ADD CONSTRAINT "os_mensagens_ordem_servico_id_fkey" FOREIGN KEY ("ordem_servico_id") REFERENCES "ordens_servico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_mensagens" ADD CONSTRAINT "os_mensagens_autor_id_fkey" FOREIGN KEY ("autor_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
