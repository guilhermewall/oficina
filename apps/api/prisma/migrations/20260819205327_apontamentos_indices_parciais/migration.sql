-- Reforça em nível de banco a regra V1 de "no máximo um intervalo aberto por
-- OS" (ver docs/ARQUITETURA.md, Controle de tempo). Prisma não expressa
-- índices únicos parciais (WHERE) no schema.prisma, por isso esta migration é
-- escrita à mão.

CREATE UNIQUE INDEX "apontamentos_tempo_aberto_por_servico_uidx"
  ON "apontamentos_tempo" ("os_servico_id")
  WHERE "finalizado_em" IS NULL;

CREATE UNIQUE INDEX "apontamentos_tempo_aberto_por_usuario_produtivo_uidx"
  ON "apontamentos_tempo" ("usuario_id")
  WHERE "finalizado_em" IS NULL AND "tipo" = 'PRODUTIVO';
