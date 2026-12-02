-- CreateEnum
CREATE TYPE "OSPecaStatus" AS ENUM ('SOLICITADA', 'COTADA', 'COMPRADA', 'RECEBIDA', 'APLICADA');

-- AlterTable
ALTER TABLE "oficina_configuracoes" ADD COLUMN     "custo_ocupacao_diaria_estimado" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "custos_funcionario" (
    "id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "salario_base" DECIMAL(10,2) NOT NULL,
    "encargos_pct" DECIMAL(5,2) NOT NULL,
    "provisao_ferias_pct" DECIMAL(5,2) NOT NULL,
    "provisao_decimo_pct" DECIMAL(5,2) NOT NULL,
    "beneficios_mensais" DECIMAL(10,2) NOT NULL,
    "outros_custos_mensais" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "horas_produtivas_mes" DECIMAL(6,2) NOT NULL,
    "vigencia_inicio" TIMESTAMP(3) NOT NULL,
    "vigencia_fim" TIMESTAMP(3),
    "criado_por_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "custos_funcionario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fornecedores" (
    "id" TEXT NOT NULL,
    "oficina_id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "contato" TEXT,

    CONSTRAINT "fornecedores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pecas" (
    "id" TEXT NOT NULL,
    "oficina_id" TEXT NOT NULL,
    "codigo" TEXT,
    "nome" TEXT NOT NULL,
    "marca" TEXT,
    "categoria" TEXT,

    CONSTRAINT "pecas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "os_pecas" (
    "id" TEXT NOT NULL,
    "ordem_servico_id" TEXT NOT NULL,
    "peca_id" TEXT,
    "descricao_avulsa" TEXT,
    "codigo_referencia" TEXT,
    "quantidade" DECIMAL(8,2) NOT NULL DEFAULT 1,
    "status" "OSPecaStatus" NOT NULL DEFAULT 'SOLICITADA',
    "fornecedor_escolhido_id" TEXT,
    "custo_unitario" DECIMAL(10,2),
    "preco_venda_unitario" DECIMAL(10,2),
    "prazo_prometido" TIMESTAMP(3),
    "recebido_em" TIMESTAMP(3),
    "aplicado_em" TIMESTAMP(3),
    "aplicado_por_id" TEXT,
    "cobrado_em" TIMESTAMP(3),
    "solicitado_por_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "os_pecas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "os_peca_cotacoes" (
    "id" TEXT NOT NULL,
    "os_peca_id" TEXT NOT NULL,
    "fornecedor_id" TEXT NOT NULL,
    "preco" DECIMAL(10,2) NOT NULL,
    "prazo_horas" INTEGER,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "os_peca_cotacoes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "custos_funcionario_usuario_id_vigencia_inicio_idx" ON "custos_funcionario"("usuario_id", "vigencia_inicio");

-- CreateIndex
CREATE UNIQUE INDEX "fornecedores_oficina_id_nome_key" ON "fornecedores"("oficina_id", "nome");

-- CreateIndex
CREATE UNIQUE INDEX "pecas_oficina_id_codigo_key" ON "pecas"("oficina_id", "codigo");

-- CreateIndex
CREATE INDEX "os_pecas_ordem_servico_id_idx" ON "os_pecas"("ordem_servico_id");

-- CreateIndex
CREATE INDEX "os_pecas_status_idx" ON "os_pecas"("status");

-- CreateIndex
CREATE INDEX "os_peca_cotacoes_os_peca_id_idx" ON "os_peca_cotacoes"("os_peca_id");

-- AddForeignKey
ALTER TABLE "custos_funcionario" ADD CONSTRAINT "custos_funcionario_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "custos_funcionario" ADD CONSTRAINT "custos_funcionario_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fornecedores" ADD CONSTRAINT "fornecedores_oficina_id_fkey" FOREIGN KEY ("oficina_id") REFERENCES "oficinas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pecas" ADD CONSTRAINT "pecas_oficina_id_fkey" FOREIGN KEY ("oficina_id") REFERENCES "oficinas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_pecas" ADD CONSTRAINT "os_pecas_ordem_servico_id_fkey" FOREIGN KEY ("ordem_servico_id") REFERENCES "ordens_servico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_pecas" ADD CONSTRAINT "os_pecas_peca_id_fkey" FOREIGN KEY ("peca_id") REFERENCES "pecas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_pecas" ADD CONSTRAINT "os_pecas_fornecedor_escolhido_id_fkey" FOREIGN KEY ("fornecedor_escolhido_id") REFERENCES "fornecedores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_pecas" ADD CONSTRAINT "os_pecas_solicitado_por_id_fkey" FOREIGN KEY ("solicitado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_pecas" ADD CONSTRAINT "os_pecas_aplicado_por_id_fkey" FOREIGN KEY ("aplicado_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_peca_cotacoes" ADD CONSTRAINT "os_peca_cotacoes_os_peca_id_fkey" FOREIGN KEY ("os_peca_id") REFERENCES "os_pecas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "os_peca_cotacoes" ADD CONSTRAINT "os_peca_cotacoes_fornecedor_id_fkey" FOREIGN KEY ("fornecedor_id") REFERENCES "fornecedores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
