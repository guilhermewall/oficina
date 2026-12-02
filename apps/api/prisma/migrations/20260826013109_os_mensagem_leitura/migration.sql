-- CreateTable
CREATE TABLE "os_mensagens_leitura" (
    "id" TEXT NOT NULL,
    "ordem_servico_id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "lida_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "os_mensagens_leitura_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "os_mensagens_leitura_ordem_servico_id_usuario_id_key" ON "os_mensagens_leitura"("ordem_servico_id", "usuario_id");

-- AddForeignKey
ALTER TABLE "os_mensagens_leitura" ADD CONSTRAINT "os_mensagens_leitura_ordem_servico_id_fkey" FOREIGN KEY ("ordem_servico_id") REFERENCES "ordens_servico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_mensagens_leitura" ADD CONSTRAINT "os_mensagens_leitura_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
