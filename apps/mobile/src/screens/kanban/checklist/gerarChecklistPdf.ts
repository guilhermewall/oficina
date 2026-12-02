import { FOTO_ENTRADA_SLOTS, formatPlacaExibicao, type OrdemServicoDetalhe, type OSMidiaResumo } from '@oficina/shared';
import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Print from 'expo-print';
import { baseURL } from '../../../services/api/client';
import { assinaturaDoChecklist } from './checklistEntrada';

export const NOME_OFICINA = 'Star Diesel';

const TERMO_DECLARACAO = 'Declaro que conferi o estado do veículo na entrada.';

function escapar(valor: string | number | null | undefined): string {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function dois(n: number) {
  return String(n).padStart(2, '0');
}

export function formatarDataHora(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()} ${dois(d.getHours())}:${dois(d.getMinutes())}`;
}

/**
 * Baixa a imagem do servidor, reduz e devolve como data URI. Embutir em base64
 * é o único jeito confiável de o expo-print (WebView nativa) mostrar a imagem:
 * URL http local costuma ser bloqueada no iOS e file:// não é lido pelo renderer.
 */
async function imagemParaDataUri(url: string, formato: 'jpeg' | 'png'): Promise<string | null> {
  try {
    const destino = new File(Paths.cache, `pdf-${Date.now()}-${Math.random().toString(36).slice(2)}.tmp`);
    const baixado = await File.downloadFileAsync(`${baseURL}${url}`, destino);
    const contexto = ImageManipulator.manipulate(baixado.uri).resize({ width: formato === 'png' ? 500 : 800 });
    const imagem = await contexto.renderAsync();
    const salvo = await imagem.saveAsync({
      base64: true,
      compress: 0.6,
      format: formato === 'png' ? SaveFormat.PNG : SaveFormat.JPEG,
    });
    baixado.delete();
    return salvo.base64 ? `data:image/${formato};base64,${salvo.base64}` : null;
  } catch {
    return null;
  }
}

async function carregarImagens(midias: OSMidiaResumo[], formato: 'jpeg' | 'png') {
  const mapa = new Map<string, string | null>();
  // Sequencial de propósito: dezenas de downloads+resize em paralelo estouram memória no aparelho.
  for (const m of midias) {
    mapa.set(m.id, await imagemParaDataUri(m.url, formato));
  }
  return mapa;
}

function imagemHtml(src: string | null | undefined, legenda: string, altura = 110) {
  const corpo = src
    ? `<img src="${src}" style="width:100%;height:${altura}px;object-fit:cover;border-radius:6px;" />`
    : `<div style="height:${altura}px;border:1px dashed #cbd5e1;border-radius:6px;display:flex;align-items:center;justify-content:center;color:#94a3b8;font-size:10px;">Foto indisponível</div>`;
  return `<div style="width:32%;margin:0 0.66% 10px 0;display:inline-block;vertical-align:top;">${corpo}<div style="font-size:10px;color:#475569;margin-top:3px;">${escapar(legenda)}</div></div>`;
}

function linha(rotulo: string, valor: string | number | null | undefined) {
  return `<tr><td style="padding:3px 0;color:#64748b;width:36%;">${escapar(rotulo)}</td><td style="padding:3px 0;color:#0f172a;font-weight:600;">${escapar(valor || '—')}</td></tr>`;
}

function titulo(texto: string) {
  return `<h2 style="font-size:13px;margin:18px 0 8px;padding-bottom:4px;border-bottom:1px solid #e2e8f0;color:#0f172a;text-transform:uppercase;letter-spacing:.5px;">${escapar(texto)}</h2>`;
}

/** Gera o PDF do checklist de entrada e devolve a URI do arquivo (em cache). */
export async function gerarChecklistPdf(os: OrdemServicoDetalhe): Promise<string> {
  const fotosEntrada = FOTO_ENTRADA_SLOTS.map((slot) => ({
    label: slot.label,
    midia: os.midias.find((m) => m.tipo === 'FOTO_ENTRADA' && m.slot === slot.chave) ?? null,
  }));
  const fotosAvaria = os.avarias.flatMap((a) => a.midias.map((m) => ({ avaria: a.descricao, midia: m })));
  const assinatura = assinaturaDoChecklist(os.midias);

  const [imgsEntrada, imgsAvaria, imgAssinatura] = await Promise.all([
    carregarImagens(
      fotosEntrada.flatMap((f) => (f.midia ? [f.midia] : [])),
      'jpeg',
    ),
    carregarImagens(
      fotosAvaria.map((f) => f.midia),
      'jpeg',
    ),
    assinatura ? carregarImagens([assinatura], 'png') : Promise.resolve(new Map<string, string | null>()),
  ]);

  const veiculo = os.veiculo;
  const descricaoVeiculo = [veiculo.marca, veiculo.modelo, veiculo.ano].filter(Boolean).join(' ');
  const temVideo = os.midias.some((m) => m.tipo === 'VIDEO_ENTRADA');
  const temAudio = os.midias.some((m) => m.tipo === 'AUDIO_RECLAMACAO');

  const avariasHtml =
    os.avarias.length === 0
      ? `<p style="font-size:11px;color:#64748b;">Nenhuma avaria registrada na vistoria.</p>`
      : `<table style="width:100%;border-collapse:collapse;font-size:11px;">${os.avarias
          .map(
            (a) =>
              `<tr><td style="padding:5px 0;border-bottom:1px solid #f1f5f9;">${escapar(a.descricao)}</td><td style="padding:5px 0;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:700;color:${a.marcada ? '#b91c1c' : '#64748b'};">${a.marcada ? 'Avaria constatada' : 'Não constatada'}</td></tr>`,
          )
          .join('')}</table>`;

  const html = `<!doctype html><html><head><meta charset="utf-8" /></head>
<body style="font-family:-apple-system,Helvetica,Arial,sans-serif;color:#0f172a;margin:0;padding:8px;">
  <div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #0f172a;padding-bottom:10px;">
    <div>
      <div style="font-size:22px;font-weight:800;">${escapar(NOME_OFICINA)}</div>
      <div style="font-size:12px;color:#475569;">Checklist de entrada do veículo</div>
    </div>
    <div style="text-align:right;font-size:12px;">
      <div style="font-size:16px;font-weight:800;">OS #${os.numero}</div>
      <div>${escapar(formatPlacaExibicao(veiculo.placa))}</div>
      <div style="color:#475569;">${escapar(formatarDataHora(os.confirmadaEm ?? os.createdAt))}</div>
    </div>
  </div>

  ${titulo('Cliente e veículo')}
  <table style="width:100%;font-size:12px;border-collapse:collapse;">
    ${linha('Cliente', os.cliente.nome)}
    ${linha('Telefone', os.cliente.telefone)}
    ${linha('Veículo', descricaoVeiculo)}
    ${linha('Placa', formatPlacaExibicao(veiculo.placa))}
    ${linha('Motorização', veiculo.motorizacao)}
    ${linha('Km na entrada', os.kmEntrada != null ? `${os.kmEntrada.toLocaleString('pt-BR')} km` : null)}
    ${linha('Combustível', os.combustivelEntrada)}
    ${linha('Vistoria feita por', os.criadoPorNome)}
    ${linha('Vistoria finalizada em', formatarDataHora(os.confirmadaEm))}
  </table>

  ${titulo('Reclamação do cliente')}
  <p style="font-size:12px;margin:0;white-space:pre-wrap;">${escapar(os.reclamacaoCliente) || '—'}</p>
  ${temAudio ? `<p style="font-size:10px;color:#64748b;margin:6px 0 0;">Áudio da reclamação gravado e arquivado na OS.</p>` : ''}

  ${titulo('Fotos de entrada')}
  <div>${fotosEntrada
    .map((f) => imagemHtml(f.midia ? imgsEntrada.get(f.midia.id) : null, f.midia ? f.label : `${f.label} (não registrada)`))
    .join('')}</div>
  ${temVideo ? `<p style="font-size:10px;color:#64748b;margin:0;">Vídeo 360° do veículo gravado e arquivado na OS.</p>` : ''}

  ${titulo('Avarias na vistoria')}
  ${avariasHtml}
  ${
    fotosAvaria.length > 0
      ? `<div style="margin-top:10px;">${fotosAvaria.map((f) => imagemHtml(imgsAvaria.get(f.midia.id), f.avaria)).join('')}</div>`
      : ''
  }

  <div style="page-break-inside:avoid;">
    ${titulo('Assinatura do cliente')}
    <p style="font-size:12px;margin:0 0 10px;">${escapar(TERMO_DECLARACAO)}</p>
    ${
      assinatura && imgAssinatura.get(assinatura.id)
        ? `<img src="${imgAssinatura.get(assinatura.id)}" style="height:90px;border-bottom:1px solid #0f172a;padding:0 24px;" />`
        : `<div style="height:70px;border-bottom:1px solid #0f172a;width:60%;color:#94a3b8;font-size:11px;">Assinatura não coletada</div>`
    }
    <div style="font-size:12px;margin-top:4px;font-weight:700;">${escapar(os.cliente.nome)}</div>
    <div style="font-size:11px;color:#475569;">${assinatura ? escapar(formatarDataHora(assinatura.createdAt)) : '—'}</div>
  </div>
</body></html>`;

  const { uri } = await Print.printToFileAsync({ html, width: 612, height: 792 });

  // O nome padrão é um UUID; com nome legível o arquivo chega assim no WhatsApp / Arquivos.
  try {
    const nome = `Checklist-OS-${os.numero}-${veiculo.placa}.pdf`;
    const destino = new File(Paths.cache, nome);
    if (destino.exists) destino.delete();
    new File(uri).move(destino);
    return destino.uri;
  } catch {
    return uri;
  }
}
