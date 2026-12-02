# Arquitetura — Oficina IA

> Documento vivo. Atualizar sempre que uma fase avançar (marcar tabelas como implementadas, ajustar o roadmap).

## Visão geral

SaaS de gestão de oficina mecânica com IA: cadastro de cliente/veículo, OS digital com kanban, chat por OS, assistente técnico de IA, controle de tempo, custo real de mão de obra, rastreabilidade de peças, financeiro por OS, auditoria automática por IA, controle de compras, dashboards gerenciais, RBAC por papel e alertas inteligentes.

## Stack

- **Backend**: NestJS + PostgreSQL + Prisma, autenticação JWT (access + refresh token opaco rotacionado).
- **Mobile**: React Native via Expo (managed + `expo-dev-client`), React Navigation, TanStack Query (server state), Zustand (client/session state), `expo-secure-store` (tokens).
- **Monorepo**: Turborepo + npm workspaces (`apps/api`, `apps/mobile`, `packages/shared`, `packages/config`).
- **Multi-tenant**: toda entidade de negócio é escopada por `Oficina` (tenant) desde o schema inicial, pensando na comercialização futura para outras oficinas.

## Mapa completo de domínios e tabelas

Cada entidade tem uma tag de fase. **Atualizado em 29/08/2026**: F1, F2, F3 completas, F5 completa (menos push) e F4 parcial já estão em `apps/api/prisma/schema.prisma` — o resto segue aqui como mapa de referência para não redesenharmos o schema a cada fase. Ver `## Próximos passos` no fim do doc.

### 1. Identidade & Multi-tenant — Fase 1 ✅ implementado
- `Oficina` (tenant): nome, cnpj, ativo
- `Usuario`: nome, email (único global — ver dívida técnica abaixo), senhaHash, role, oficinaId
- `RefreshToken`: usuarioId, tokenHash (sha256), expiresAt, revokedAt, replacedBy
- `OficinaConfiguracao`: margem mínima peças/geral, tolerância de desvio de horas (usada só a partir da Fase 4/5)

**Dívida técnica registrada**: `Usuario.email` é único globalmente (não por oficina) para simplificar o login enquanto só existe uma oficina real. Quando o SaaS tiver múltiplas oficinas e um mesmo e-mail puder existir em mais de uma, migrar para unicidade composta `[oficinaId, email]` + seletor de tenant no login.

### 2. CRM / Veículos — Fase 2 ✅ implementado
- `Cliente`: nome, cpfCnpj, telefone, email, oficinaId
- `Veiculo`: clienteId, marca, modelo, ano, motorizacao, placa, km, combustivel

### 3. Ordem de Serviço (núcleo) — Fase 2/3 ✅ implementado
- `OrdemServico`: numero, clienteId, veiculoId, status (kanban: ENTRADA→AGUARDANDO_DIAGNOSTICO→EM_DIAGNOSTICO→ORCAMENTO→AGUARDANDO_APROVACAO→APROVADO→AGUARDANDO_PECAS→EM_EXECUCAO→EM_TESTE→FINALIZADO→AGUARDANDO_RETIRADA→ENTREGUE)
- `OSHistorico`: log de mudanças de campo/status
- `OSMidia`: fotos/vídeo/áudio/assinatura (entrada e aprovação)
- `OSAvaria`: avaria marcada na vistoria (não estava no mapa original, entrou junto do wizard de entrada)
- `OSDiagnostico`: mecânico atribuído + parecer (1:1 por OS, não estava no mapa original)
- `OSMensagem` + `OSMensagemLeitura`: chat da OS (texto/foto por enquanto, sem vídeo/áudio) com confirmação de leitura por usuário — implementado em 26/08/2026
- `TipoServico`: catálogo (turbina, bicos injetores, bomba de alta, motor, cabeçote, suspensão, freios, diagnóstico, revisão, elétrica, ...)
- `OSServico`: item de serviço da OS (tipoServicoId, descrição, tempoPrevisto, valorCobrado)
- `OSServicoAtribuicao`: usuarioId, papel na tarefa, prioridade, prazo

**Ainda não implementado desta fase**: `OSServicoAdicional` (problema achado na desmontagem) e `Notificacao` genérica — hoje só existe alerta implícito via badge de não lidas do chat, não uma tabela de notificação de verdade.

### 4. Controle de tempo — Fase 3 ✅ implementado
- `ApontamentoTempo`: osServicoId, usuarioId, início/pausa/retomada/fim, tipo (produtivo/parado), motivoPausaId
- `MotivoPausa`: catálogo (aguardando peça, aguardando aprovação, aguardando ferramenta, aguardando terceiro, problema adicional, funcionário direcionado a outro veículo, diagnóstico mais complexo, outro)

**Ainda não implementado**: `TipoServicoHistoricoTempo` (tempo médio agregado por tipoServico+modelo) — é a base da IA de previsão de tempo (Fase 6), então só entra quando a IA voltar a ser prioridade.

### 5. RH / Custo de mão de obra — Fase 4 ⚠️ parcial
- `CustoFuncionario`: usuarioId, salário, encargos, benefícios, vale-transporte, vale-refeição, horas extras, adicionais, férias provisionadas, 13º provisionado, FGTS, outros custos, vigênciaInicio — **implementado**
- `FuncionarioDisponibilidade` — **não implementado**
- Custo/hora produtiva, custo de mão de obra por OS e comparação horas vendidas×utilizadas são **calculados** (CustoFuncionario + ApontamentoTempo + OSServico.tempoPrevisto), sem tabela própria.

### 6. Peças & Compras — Fase 3/4 ✅ implementado (modelo diferente do mapeado originalmente)
- `Peca`: código, nome, marca, categoria
- `Fornecedor`: nome, contato
- `OSPeca`: vínculo peça↔OS — **acumula o que o mapa original separava em `SolicitacaoCompra`/`Compra`** num único ciclo de vida via `status` (SOLICITADA→COTADA→COMPRADA→RECEBIDA→APLICADA), com `solicitadoPorId`/`aplicadoPorId`, `custoUnitario`, `precoVendaUnitario`
- `OSPecaCotacao`: cotações por `OSPeca` (fornecedor, preço, prazo) — é o que o mapa original chamava de `Cotacao`

**Ainda não implementado**: `PecaPreco` (série histórica de preço por peça/fornecedor, independente de uma cotação pontual).

### 7. Financeiro por OS — Fase 4/5
- `OSFinanceiroOrcado`: snapshot na aprovação (peças, mão de obra prevista, custo previsto, venda, lucro previsto)
- `OSFinanceiroRealizado`: snapshot no fechamento (peças reais, mão de obra utilizada, custo real, venda, lucro real)

### 8. Auditoria financeira — Fase 5 ✅ implementado (29/08/2026, modelo diferente do mapeado originalmente)
- `AuditoriaOcorrencia` (não `AuditoriaOS`): oficinaId, ordemServicoId, tipo, descricao, impactoValor, status (PENDENTE/RESOLVIDA), resolvidoPorId/resolvidoEm
- **Sem `RegraAuditoria`** como catálogo configurável — só 3 regras fixas em `AuditoriaFinanceiraService` (mesmo princípio de não construir RBAC granular de forma especulativa, ver observação abaixo): peça aplicada abaixo da margem mínima (`margemMinimaPecasPct`), OS entregue abaixo da margem geral mínima (`margemMinimaGeralPct`), desvio de horas acima da tolerância (`toleranciaDesvioHorasPct`) — todas avaliadas por evento (aplicar peça / mudar status pra ENTREGUE / finalizar apontamento), sem worker.

**Já existe uma coisa com nome parecido mas que é outra feature**: a tela "Auditoria" da OS (`OSAuditoriaScreen`, endpoint `GET /ordens-servico/:id/auditoria`) é uma **linha do tempo** de eventos (status alterado, serviço iniciado/pausado, peça solicitada/cotada/aplicada, mídia adicionada, ...) gerada por `PainelService`-like regras a partir de `OSHistorico`/`ApontamentoTempo`/`OSPeca`, sem tabela própria (`AuditoriaEventoResumo`/`AuditoriaResumo` em `@oficina/shared`). Isso **não é** a auditoria financeira desta seção — são duas features diferentes com nome parecido.

### 9. Alertas — Fase 5 ⚠️ implementado dentro do app, push pendente (29/08/2026)
- `Alerta`: oficinaId, tipo (`ENTRADA_VEICULO`/`ENTREGA`/`VEICULO_PARADO` — só o que não tinha versão ao vivo já calculada no Painel, ver seção 11), ordemServicoId, mensagem, criadoEm, lidoEm
- **`DispositivoUsuario`/expoPushToken não implementado** — decisão do usuário em 29/08/2026: notificação só dentro do app por enquanto, porque push de verdade exige sair do Expo Go pra um dev client (`expo-dev-client` + build nativo), mudança de ambiente maior que o time optou por adiar.

**Mecanismo de disparo (sem IA)**: `ENTRADA_VEICULO` dispara em `OrdensServicoService.confirmar` (não em `criar`, pra não notificar rascunho abandonado), `ENTREGA` dispara em `mudarStatus` quando o novo status é `ENTREGUE`. `VEICULO_PARADO` usa `@nestjs/schedule` (`@Cron(EVERY_30_MINUTES)` em `AlertasService`) varrendo OS sem mudança de `statusDesde` há mais de 48h. Todo `criar()` é idempotente (não duplica enquanto o alerta anterior do mesmo tipo/OS não for lido). Tudo determinístico — LLM só entraria, opcionalmente, para redigir o resumo textual da seção 32.

**Pendência real**: religar push quando o time migrar pra dev client — o modelo de dados já está pronto (só falta `DispositivoUsuario` + `expo-server-sdk` no backend + `expo-notifications` no app).

### 10. Assistente técnico IA — Fase 6
- `ConversaAssistente` / `ConversaMensagem`: histórico do chat técnico
- `FonteTecnica`: metadata das fontes técnicas confiáveis citadas (RAG) — a IA nunca inventa torque/pressão/folga/sequência de aperto sem uma fonte aqui

### 11. Dashboards / Indicadores — Fase 6/7 ⚠️ básico implementado
Sem tabelas novas — queries agregadas sobre as entidades acima. **Já existe** (`PainelService`/`GestorHomeScreen`): faturamento×custo e série diária do período, horas produtivas do mês, resumo em texto por regras, lista "OS que precisam de você". **Ainda não existe**: produtividade por funcionário, rentabilidade por tipo de serviço, histórico do veículo por placa, visão do dono separada da do gestor.

### RBAC granular (observação)
O enum `Role` cobre a Fase 1. Uma tabela de permissões configuráveis por oficina/usuário só deve ser avaliada se o cliente pedir granularidade além do papel fixo — não construir de forma especulativa.

## Roadmap de fases

| Fase | Entrega | Status | Itens do doc mestre do cliente |
|---|---|---|---|
| **F1** | Auth/RBAC + login + navegação por papel | ✅ completa | base para todo o resto |
| **F2** | Cadastro cliente/veículo + OS básica + Kanban | ✅ completa | 1, 2, 3 |
| **F3** | Chat da OS + controle de tempo + peças/compras básico | ✅ completa (26/08/2026) | 4, 5, 7, 9, 16, 17, 23, 24 |
| **F4** | Custo de mão de obra + margem de peças + financeiro por OS | ⚠️ parcial — falta financeiro por OS | 10–15, 18, 20, 21 |
| **F5** | Auditoria automática + alertas | ⚠️ completa (29/08/2026), push fica pra quando migrar de Expo Go | 19, 22, 31 |
| **F6** | Assistente técnico IA + IA de previsão de tempo + base de conhecimento | ⏸️ pausada por decisão do cliente (24/08/2026, ver `docs/IA.md`) | 6, 8, 29 |
| **F7** | Dashboards avançados + produtividade + rentabilidade + visão do dono | ⚠️ básico pronto, avançado não iniciado | 25–28, 32 |

## Fase 1 — Login e roteamento por papel

- Papel do usuário é fixo, definido no cadastro (enum `Role` no backend). A tela de login mostra cards de papel (`RoleSelectScreen`) só por UX — a autorização real vem do `role` retornado pelo backend via JWT após e-mail+senha.
- Depois de autenticar, o app roteia para a home do papel **real** do usuário; se divergir do card clicado, toast leve, nunca tela de erro.
- Endpoints: `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`. Sem cadastro público — usuários iniciais vêm de `apps/api/prisma/seed.ts`.

## Próximos passos

> Atualizado em 29/08/2026, logo depois de fechar auditoria financeira + alertas (F5). IA segue pausada — ver `docs/IA.md` antes de considerar qualquer item que dependa dela.
>
> Ideias de produto ainda **não agendadas** (agendamento, sino de notificações, contadores de pátio, assinatura no dispositivo do cliente, pagamento/billing, tema claro-escuro) ficam em [`BACKLOG-PRODUTO.md`](BACKLOG-PRODUTO.md), com a recomendação técnica de cada uma. Este doc lista só o que já está acordado.

1. ~~**Revisar o perfil Mecânico**~~ — **repriorizado em 10/09/2026**: os itens de [`BACKLOG-PRODUTO.md`](BACKLOG-PRODUTO.md) vêm antes (começando por contadores de pátio + sino, depois billing e agendamento). A revisão do Mecânico continua pendente, só saiu da frente da fila.
2. **Financeiro por OS** (fecha F4) — `OSFinanceiroOrcado`/`OSFinanceiroRealizado` (seção 7). Depende de decidir o que exatamente entra no snapshot de orçado (na aprovação) e realizado (no fechamento), já que custo de mão de obra e margem de peças já são calculáveis a partir do que existe.
3. **Push notification** (fecha F5 de verdade) — hoje os alertas só aparecem dentro do app (seção 9). Exige sair do Expo Go pra um dev client (`expo-dev-client`, `npx expo run:android` ou EAS Build) antes de instalar `expo-notifications`/`expo-server-sdk` — decisão consciente de adiar por ser mudança de ambiente, não só código.
4. **Revisar Proprietário e Financeiro na UI** — ainda usam tabs/telas placeholder (`tabsByRole.ts`) e nunca foram revisados a fundo.
5. **`OSServicoAdicional` e `Notificacao` genérica** (resto da F3, seção 3) — menor prioridade, nenhum fluxo hoje depende deles ainda.
6. **IA** — só reconsiderar quando o cliente destravar (`docs/IA.md`); até lá, nenhuma tarefa deve pressupor LLM disponível.
