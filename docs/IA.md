# IA no produto — estado atual e decisões

> **Status: pausado por decisão do cliente (24/08/2026).** A infraestrutura está
> pronta e desligada. Nada é enviado a provedor externo hoje.

## O que já existe no código

| Peça | Onde | Estado |
|---|---|---|
| Flag de opt-in por oficina | `OficinaConfiguracao.iaAtivada` (default `false`) | Pronto e testado |
| Porteiro (bloqueia sem opt-in) | `TranscricaoService.transcrever()` → `OficinasService.iaEstaAtivada()` | Pronto — retorna 403 |
| Endpoint de recursos | `GET /oficinas/recursos` (qualquer papel logado) | Pronto |
| Transcrição de áudio | `POST /transcricao/audio` → Gemini | Escrito, **nunca executado de verdade** |
| App: ditado de reclamação | `GravadorAudio` com prop `onTranscrito` | Só aparece se `iaAtivada` |

**Todas as oficinas estão com `iaAtivada = false`.** Sem isso, o endpoint responde
403 antes de qualquer chamada externa. Sem `GEMINI_API_KEY`, responde 503.

## Decisões tomadas

1. **Chave centralizada, não por cliente.** Custo apurado: R$ 0,87–10,08 por
   oficina/mês (50–400 OS). Não justifica a fricção de pedir conta e cartão
   internacional ao dono da oficina. Chave própria por cliente também **não**
   transfere responsabilidade LGPD — o código que envia os dados é o nosso.

2. **Provedor: Gemini, plano pago.** No plano gratuito o Google treina os
   modelos com o conteúdo enviado e revisores humanos podem lê-lo — inaceitável
   para áudio de cliente real. O projeto do Google Cloud da chave **precisa** ter
   faturamento ativo.

3. **Uma chave por ambiente**, não por funcionalidade. A mesma chave atende
   transcrição, visão e chat. Separar dev/produção permite revogar uma sem
   derrubar a outra. Custo por oficina se mede no nosso código, não por chave.

4. **Sem RAG por enquanto.** Os dados são estruturados e sabemos qual registro
   queremos — consulta ao Postgres por placa/OS ganha de busca vetorial em
   precisão e custo. RAG só entra se aparecer acervo não estruturado (manual de
   fabricante, boletim de recall, laudo em texto livre).

## Pendências antes de ligar em produção

- [ ] **Decidir região**: Vertex AI em São Paulo ou Azure OpenAI Brazil South.
      Hoje a chamada vai para os EUA, que não têm decisão de adequação da ANPD.
      O Google publica cláusulas-padrão aprovadas pela ANPD; a OpenAI (API
      direta) não. Prazo de adaptação da Resolução 19/2024 encerrou em 23/08/2025.
- [ ] **Validar o formato de áudio na prática.** O app grava `.m4a` (container
      MP4 + AAC). A lista curta da doc do Gemini não cita `m4a`/`mp4`; o SDK
      oficial do Google tem testes enviando `.m4a` como `audio/mp4` e o Firebase
      AI Logic documenta ambos. **Pesquisas divergiram** — o caminho à prova de
      falhas é remux para AAC (`ffmpeg -i in.m4a -c:a copy -f adts out.aac`) e
      enviar como `audio/aac`, mas isso adiciona ffmpeg como dependência.
      O risco de não resolver: falha **silenciosa** (o modelo devolve texto
      inventado em vez de erro).
- [ ] **Advogado de proteção de dados** antes do primeiro cliente pagante:
      transferência internacional, classificação do áudio de voz, e o texto de
      aviso que a oficina usará com o cliente final dela.
- [ ] **Medição e teto por oficina** — sem isso não dá para precificar nem
      detectar abuso.
- [ ] **Alerta de orçamento** no Google Cloud.

## Próximos recursos mapeados (não iniciados)

- **Leitura de placa por foto.** Não roda dentro do Expo Go (não existe módulo
  Expo de OCR; ML Kit e VisionCamera exigem dev client). Caminhos: foto única
  processada no servidor, ou sair do Expo Go para dev build e ler ao vivo.
- **Chat de apoio ao mecânico.** É onde o custo pode crescer, porque cada
  pergunta carrega o histórico. Regra: modelo barato por padrão, teto por
  oficina, sem "pergunte à vontade" ilimitado. Referência: o mesmo chat custa
  R$ 4/mês num modelo barato e R$ 135/mês num modelo premium.
- **Resumo do painel por IA.** Hoje é gerado por regras em
  `PainelService.gerarResumoRegras()` e `gerarResumoTimelineRegras()` — os dois
  pontos já estão isolados para virar chamada de IA sem mexer no resto.

## Regras que valem desde já

- **Nunca usar chave de plano gratuito com dado real de cliente.** Isso é
  incidente de dados, não economia.
- **Nunca colocar chave de IA no app.** Tudo `EXPO_PUBLIC_*` é visível para quem
  baixar o aplicativo. A chave mora só no backend.
- **Não construir identificação de pessoa por voz.** Isso reclassifica o áudio
  como dado sensível e muda todo o regime legal.
- **Apagar o áudio depois de transcrever**, guardando só o texto — quando o
  fluxo for para produção.

## Referência completa

Análise de custo, comparativo de provedores e fundamentação legal:
https://claude.ai/code/artifact/5d4653d6-638e-4c20-b0a9-14f87bb8aee4
