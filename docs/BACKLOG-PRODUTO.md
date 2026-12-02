# Backlog de produto

> Documento vivo. Diferente de [`ARQUITETURA.md`](ARQUITETURA.md), que registra o schema e o roadmap de fases já acordado, aqui ficam **ideias e decisões de produto ainda não agendadas**, com a recomendação técnica de cada uma para não perder o raciocínio.
>
> Origem desta rodada: análise de um concorrente ("Órbita", app de gestão de estética/oficina automotiva) em 10/09/2026, a partir de um anúncio com prints do app.

## O que o concorrente mostra que nós não temos

Para referência ao ler os itens abaixo, os prints do concorrente mostravam: dashboard com faturamento do dia + meta, **sino de notificações no header**, card **"Carros no pátio"** com 4 contadores (Para fazer / Em serviço / Concluído / Pago), **lista de agendamentos do dia** com status de confirmação, tela de finanças com série diária, e uma **aba Agenda** na tab bar. Tema escuro com amarelo como cor de destaque.

---

## 1. Sino de notificações no header — ✅ implementado (10/09/2026)

**Como ficou**: sino no header do Painel com badge vermelho (mesma contagem do badge da aba "Ação necessária": alertas não lidos + OS que precisam de você). Tocar troca para aquela aba. Só no Dashboard, como decidido.

**Hoje**: os alertas da F5 (`Alerta`: entrada de veículo, entrega, veículo parado) vivem na aba "Ação necessária" dentro do Painel, com badge de contagem na própria aba (`PainelAbasTabs`). Funciona, mas só é descoberto por quem abre o Painel e repara nas abas.

**Por que mexer**: um sino no header comunica "tem coisa nova pra você" de forma muito mais instintiva, e é o padrão que o usuário já conhece de outros apps.

**Como faria**: ícone de sino com dot/contagem no header, reusando `useAlertasContagemQuery` (já existe, `alertasApi.ts`), abrindo a aba "Ação necessária" do Painel. Trabalho pequeno.

**Decidido (10/09/2026)**: sino fica **somente na aba Dashboard/Painel**, não nas outras telas. Isso dispensa extrair um header compartilhado (hoje cada tela desenha o header dela na mão), então o item fica bem contido.

---

## 2. Agendamento

**Pergunta original**: dá pra encaixar agendamento junto com a OS que já vai para o kanban?

**Decidido (10/09/2026)**: tabela `Agendamento` própria, e a **OS só é criada no check-in** (quando o cliente chega), não no momento do agendamento. Ver "Por que a OS só no check-in" abaixo.

**Resposta curta**: dá, e faz sentido, mas **não como um status novo dentro de `OrdemServicoStatus`**. Recomendo tabela `Agendamento` separada que "vira" OS no check-in.

**Por que não um status `AGENDADO` antes de `ENTRADA`**:
1. O kanban passaria a mostrar carros que **não estão fisicamente no pátio**, quebrando o significado de "Carros na oficina" no Painel e do alerta `VEICULO_PARADO` (que hoje assume que a OS parada = carro parado ocupando elevador).
2. `OrdensServicoService.confirmar()` exige fotos dos 6 slots + vídeo 360° + assinatura de entrada. Nada disso existe antes do carro chegar, então a OS ficaria num limbo de rascunho por dias.
3. Agendamento que não vira nada (cliente faltou) sujaria a numeração de OS e as métricas de faturamento/margem.

**Como faria**:
- `Agendamento`: `oficinaId`, `clienteId?`/nome+telefone livre (quem agenda pode não ser cliente cadastrado ainda), `veiculoId?`/placa livre, `dataHora`, `servicoPrevistoDescricao`, `status` (`AGENDADO` → `CONFIRMADO` → `COMPARECEU` / `FALTOU` / `CANCELADO`), `ordemServicoId?` (preenchido no check-in), `observacao`.
- Tela "Agenda" (lista do dia + calendário), no mesmo espírito do que o concorrente mostra.
- Botão "Check-in" no agendamento abre o wizard de entrada de veículo **já pré-preenchido** com cliente/veículo/reclamação, e ao confirmar a OS grava `ordemServicoId` de volta no agendamento.

**Ganho extra**: taxa de comparecimento e no-show fica mensurável, e a agenda do dia é uma query simples por data em vez de garimpar o kanban.

### Por que a OS só no check-in, e não já no agendamento

Dois efeitos colaterais concretos no código que já existe hoje (verificados em 10/09/2026):

1. **Alerta falso de veículo parado**. O cron `AlertasService.avaliarVeiculosParados` filtra por `status != ENTREGUE` e `statusDesde` mais velho que 48h, **sem olhar `confirmadaEm`**. Uma OS criada no ato do agendamento para dali cinco dias começaria a disparar "OS parada há mais de 48h sem avançar de status" antes do carro sequer chegar na oficina.
2. **Confusão com rascunho do wizard**. `rascunhoAberto()` busca OS com `confirmadaEm: null` criada nas últimas 24h pelo próprio usuário, para oferecer "retomar entrada em andamento". Um agendamento recém-criado cairia exatamente nesse filtro e apareceria como rascunho a retomar, o que é semanticamente errado.

Some a isso: `OrdemServico.numero` é `autoincrement()`, então agendamento que vira no-show deixaria buraco na numeração de OS, coisa que oficina e contabilidade reparam.

Nada disso é impossível de contornar (bastaria filtrar `confirmadaEm` no cron e distinguir rascunho de agendamento), mas é custo e risco desnecessários para não ganhar nada em troca: a OS não tem função nenhuma antes do carro existir fisicamente. Os dados provisórios (nome, telefone, placa, serviço previsto) ficam no próprio `Agendamento` e o check-in pré-preenche o wizard, que já sabe fazer lookup por placa.

### 2b. Lembrete automático por WhatsApp antes do horário

**O que é**: algumas horas antes do agendamento, mandar mensagem no WhatsApp lembrando o cliente. Reduz no-show, que é a dor real de quem agenda.

**Como faria**: reusa a infra de cron que a F5 já trouxe (`@nestjs/schedule`, hoje usado no `VEICULO_PARADO`) varrendo agendamentos da janela e disparando. Precisa de `lembreteEnviadoEm` no `Agendamento` para não duplicar a cada rodada, mesma ideia do `criar()` idempotente de `AlertasService`.

**Decisões em aberto (é onde está o peso deste item)**:
- **Provider**: WhatsApp Business API oficial (Meta Cloud API) ou intermediário (Twilio, Z-API, Evolution...). A API oficial exige **template pré-aprovado** para mensagem iniciada pela empresa — lembrete de agendamento se encaixa na categoria "utility", que é permitida, mas o template precisa ser submetido e aprovado antes.
- **Custo por mensagem**: diferente da IA (que está pausada por custo/LGPD), aqui o custo é por conversa e recai sobre nós ou é repassado à oficina. Precisa entrar na conta do plano.
- **Opt-in do cliente final**: mandar mensagem para o cliente da oficina exige base legal. É o mesmo tipo de análise já prevista em [`IA.md`](IA.md), e vale levar junto ao advogado.
- **Quem aparece como remetente**: número da oficina ou nosso número? Muda a percepção do cliente final e a estrutura de conta no provider.

**Nota**: este item depende do agendamento existir, mas as decisões acima podem (e devem) andar em paralelo, porque aprovação de template e definição de provider têm prazo próprio.

---

## 3. Card "Carros no pátio" com contadores por estágio — ✅ implementado (10/09/2026)

**Como ficou**: `PainelResumo.patio` (`aFazer` / `emServico` / `prontos`) calculado em `PainelService.montarPatio` a partir de um único `groupBy` por status, agrupado pelas famílias de `FAMILIA_POR_STATUS`. O mesmo groupBy alimenta o total (`carrosNaOficina`), então total e partes nunca divergem. No app, `PatioCard` na aba Visão geral, e o antigo KPI "Carros na oficina" foi **removido** por ficar redundante (o total agora aparece no header do card).

**Validado em 10/09/2026** contra o kanban agrupado: `aFazer` 16 = soma dos 7 status de pré-execução, `emServico` 7 = em execução (4) + em teste (3), `prontos` 4 = finalizado (3) + aguardando retirada (1), total 27 = soma das partes. O ponto crítico conferido foi que as 130 OS `ENTREGUE` ficam **fora** da conta — se vazassem, o card diria 157 carros no pátio.

**Ficou de fora, de propósito**: tocar num contador individual não filtra o Kanban. Os chips do Kanban hoje são por **status individual** (12 chips com scroll horizontal, incluindo o aviso "arraste para ver as 12 etapas"), então mandar "A fazer = 12" para um chip que mostra 2 seria enganoso. Filtrar por família exigiria agrupar os chips do Kanban em 3 famílias com drill-down, o que é redesenhar aquela tela. Por ora, "Ver todos" abre o Kanban sem filtro. **Se for fazer o drill-down, aproveitar para resolver o problema dos 12 chips de uma vez.**

### Notas originais do levantamento

**Hoje**: o Painel tem os KPIs "Carros na oficina" (total), "Entregues hoje" e "Atrasados". O total responde "quantos carros tenho", mas não "quantos faltam começar / estão em serviço / já terminaram".

**Concordo que vale**: é a informação que o gestor olha primeiro ao chegar na oficina, e hoje ele precisa contar cartão no kanban pra saber.

**Como faria (barato)**: já existe `FAMILIA_POR_STATUS` em `@oficina/shared` agrupando os 12 status em 3 famílias — `PRE_EXECUCAO` (entrada até aguardando peças), `EXECUCAO` (em execução/em teste) e `FINALIZACAO` (finalizado/aguardando retirada/entregue). O card usa exatamente esse agrupamento, então não precisa inventar categoria nova:
- **A fazer** = `PRE_EXECUCAO`
- **Em serviço** = `EXECUCAO`
- **Finalizado** = `FINALIZACAO` (excluindo `ENTREGUE`, que já saiu do pátio)

Tocar num contador navega pro Kanban filtrado por aquela família. `listarKanban` já aceita `status[]`, então basta mapear família → lista de status.

**Nota**: o 4º contador do concorrente ("Pago") depende do item 5a abaixo, porque hoje não temos noção de pagamento da OS.

---

## 4. Assinatura do cliente no dispositivo dele (não no celular do operador)

**Hoje**: `AssinaturaModal.tsx` (`react-native-signature-canvas`) coleta a assinatura **no aparelho do funcionário**, em dois pontos obrigatórios do fluxo: `ASSINATURA_ENTRADA` (exigida por `confirmar()`) e `ASSINATURA_APROVACAO` (exigida para avançar para `APROVADO`).

**O problema é real, e é duplo**:
- **UX**: passar o celular do funcionário para a mão do cliente é desconfortável e destoa do resto do fluxo.
- **Prova**: um rabisco coletado no aparelho do operador não comprova *quem* assinou. Se o cliente contestar um orçamento aprovado, a oficina não tem muito o que mostrar.

**Opções**:
- **(a) Link/QR temporário** — backend gera token de curta duração, cliente abre no próprio celular, assina e envia. Resolve UX e prova de uma vez. Custo: exige uma superfície **web** (hoje o monorepo não tem front web) + rota pública autenticada por token.
- **(b) Foto do documento assinado no papel** — mais simples, reusa o upload de mídia que já existe, zero infra nova. Mas mantém papel no fluxo, o que é meio contramão do produto.
- **(c) Manter no aparelho do operador, reforçando a prova** — junto da imagem, registrar nome + CPF digitados pelo cliente, timestamp e (opcional) geolocalização.

**Recomendação**: (c) agora, porque é barato e melhora a prova sem mudar o fluxo, e (a) como alvo, porque é o que resolve a objeção de vez. Manter (b) como saída offline (oficina sem sinal).

**Decisão que precisa de apoio jurídico**: assinatura eletrônica simples é válida quando as partes aceitam e há como comprovar autoria e integridade (MP 2.200-2/2001). O mesmo advogado de proteção de dados já previsto em [`IA.md`](IA.md) pode avaliar os dois temas juntos, já que ambos travam antes do primeiro cliente pagante.

**Impacto técnico**: metadados de assinatura não cabem bem em `OSMidia` (que é genérica para foto/vídeo/áudio). Provavelmente entra uma tabela `OSAssinatura` própria.

---

## 5. Pagamento: são dois assuntos diferentes

Vale separar, porque foram mencionados juntos mas têm risco, prazo e complexidade bem distintos.

**Decidido (10/09/2026)**: por enquanto, **só o 5b** (a oficina pagando a nossa assinatura). O 5a (oficina cobrando o cliente final) sai do escopo atual e fica registrado aqui apenas como referência futura.

### 5a. Oficina cobrando o cliente final (gateway de pagamento) — fora de escopo por agora

**O que é**: a oficina recebe o pagamento da OS pelo app (Pix, cartão, link de pagamento).

**Impacto quando entrar**: destrava o contador "Pago" do item 3, fecha o ciclo do financeiro que já existe (`OSPeca.cobradoEm`, faturamento do Painel) e melhora a conciliação.

**Se/quando voltar à pauta, decidir**: qual gateway (Mercado Pago / Asaas / Pagar.me / Stripe), quais meios (Pix é o mais provável no público-alvo), e principalmente **quem é o titular do recebimento**. Recomendação registrada: o dinheiro vai direto pra conta da oficina, não passa por nós. Virar intermediário financeiro traz obrigação regulatória e de compliance que não faz sentido nesta fase.

### 5b. Oficina assinando o nosso SaaS (billing) — **este é o escopo atual**

**O que é**: **menu dedicado** de "Minha assinatura" para Proprietário/Gestor (confirmado em 10/09/2026) com plano, valor, dia da renovação, tempo restante até o encerramento do contrato, histórico de faturas e status (ativo / atrasado / cancelado).

**Como faria**: `Assinatura` (`oficinaId`, plano, status, `inicioEm`, `renovaEm`, `canceladoEm`) + `Fatura` (valor, vencimento, pagoEm, status). E um guard de assinatura ativa junto do `JwtAuthGuard`, porque a regra de "o que acontece quando vence" precisa ser aplicada no backend, não só escondendo tela no app.

Entrada no app: o menu "Mais" (`MaisStackNavigator`/`MenuOpcoes`) já é o lugar natural, hoje ele tem "Custo de funcionários" visível só para Financeiro/Proprietário — o mesmo padrão de item condicionado por papel serve aqui.

**Decisões em aberto**:
- O que exatamente acontece no vencimento? Bloqueio total, somente leitura, ou período de tolerância? É decisão comercial e muda o guard.
- Qual provider de cobrança recorrente (Stripe / Asaas / Mercado Pago assinaturas), e se o pagamento é feito dentro do app ou por link externo. Cobrança dentro do app em iOS/Android encosca em regra de loja para venda de assinatura digital, então **link externo/web tende a ser o caminho mais simples**.
- Quais planos e limites existem (por usuário? por OS/mês? plano único?). Sem isso definido, o modelo de `Assinatura` fica no ar.

---

## 6. Tema claro/escuro e paleta com mais vida

**Hoje**: `tailwind.config.js` com `theme.extend` vazio, `global.css` só com as diretivas do Tailwind, **zero** uso de `dark:` ou `useColorScheme` no app. Todas as cores são utilitárias do Tailwind direto (`slate`, `emerald`, `red`) e boa parte está **hardcoded em hex** nas props de ícone (`#0f172a`, `#94a3b8`, `#dc2626`...), que não passam por `className`.

**O que precisa acontecer**:
1. Definir a paleta em `tailwind.config.js` com nomes **semânticos** (`fundo`, `superficie`, `texto`, `primaria`, `sucesso`, `alerta`) em vez de espalhar `slate-900` pelo código.
2. Ligar `darkMode` no NativeWind e usar `dark:` a partir dos tokens.
3. Tirar os hex hardcoded dos ícones para um hook/objeto de tema, senão os ícones não acompanham a troca.

**Esforço**: é refactor transversal, toca praticamente toda tela. Melhor fazer de uma vez do que aos poucos, senão o app fica meio escuro e meio claro por um tempo. De acordo em deixar para depois, como já foi sinalizado.

---

## Priorização acordada (10/09/2026)

Decidido priorizar estes itens **antes** da revisão do perfil Mecânico, que estava como próximo passo em [`ARQUITETURA.md`](ARQUITETURA.md) e fica para depois.

| Ordem | Item | Por que nesta posição |
|---|---|---|
| ~~1~~ | ~~Card "Carros no pátio" (3) + sino no Dashboard (1)~~ | ✅ **feito e validado em 10/09/2026** (contadores conferidos contra o kanban) |
| 2 | Assinatura do SaaS / billing (5b) | Destrava nossa receita e é pré-requisito pra cobrar qualquer cliente |
| 3 | Agendamento (2) | Feature nova de peso, e é o gap mais visível contra o concorrente |
| 4 | Lembrete por WhatsApp (2b) | Depende do agendamento; decisões de provider/template/opt-in podem andar em paralelo |
| 5 | Assinatura no dispositivo do cliente (4) | Decisão jurídica pode andar em paralelo desde já |
| 6 | Tema + paleta (6) | Refactor transversal, melhor quando o conjunto de telas estabilizar |
| — | Cobrança do cliente final (5a) | Fora de escopo por decisão de 10/09/2026 |

**Também pendente, de fases anteriores** (ver `ARQUITETURA.md`): financeiro por OS orçado×realizado (fecha F4), push notification (fecha F5), revisão dos perfis Mecânico, Proprietário e Financeiro.
