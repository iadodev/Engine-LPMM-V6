// Conversa com o servidor do Render Studio. Toda ação leva o cabeçalho X-Studio (o servidor recusa sem ele).

export class ErroApi extends Error {
  constructor(msg, status, dados) { super(msg); this.status = status; this.dados = dados; }
}

export async function api(caminho, { metodo = 'GET', corpo, cabecalhos = {} } = {}) {
  const opc = { method: metodo, headers: { ...cabecalhos }, credentials: 'same-origin', cache: 'no-store' };
  if (metodo !== 'GET') opc.headers['X-Studio'] = '1';
  if (corpo !== undefined) { opc.headers['Content-Type'] = 'application/json'; opc.body = JSON.stringify(corpo); }
  let r;
  try { r = await fetch(caminho, opc); } catch { throw new ErroApi('Sem conexão com o servidor do Render Studio. Ele está ligado?', 0); }
  let dados = null;
  try { dados = await r.json(); } catch { /* resposta sem JSON */ }
  if (!r.ok) throw new ErroApi(dados?.erro || `Erro ${r.status}`, r.status, dados);
  return dados;
}

// envio de arquivo com progresso REAL (bytes enviados)
export function enviarArquivo(caminho, arquivo, aoProgresso) {
  return new Promise((ok, falha) => {
    const x = new XMLHttpRequest();
    x.open('POST', caminho);
    x.setRequestHeader('X-Studio', '1');
    x.setRequestHeader('Content-Type', 'application/octet-stream');
    x.upload.onprogress = (e) => { if (e.lengthComputable) aoProgresso?.(e.loaded / e.total); };
    x.onload = () => {
      let dados = null;
      try { dados = JSON.parse(x.responseText); } catch { /* sem JSON */ }
      if (x.status >= 200 && x.status < 300) ok(dados); else falha(new ErroApi(dados?.erro || `Erro ${x.status}`, x.status, dados));
    };
    x.onerror = () => falha(new ErroApi('A conexão caiu durante o envio.', 0));
    x.send(arquivo);
  });
}

// canal de eventos (SSE): o servidor manda o estado da tarefa sempre que algo muda.
// Se a conexão cair, o navegador reconecta sozinho; ao voltar, recebe o estado atual (serve para recarregar a página).
export function ouvirEventos({ aoTarefa, aoConexao }) {
  let es = null;
  let tentativas = 0;
  const abrir = () => {
    es = new EventSource('/api/eventos');
    es.addEventListener('open', () => { tentativas = 0; aoConexao?.('ok'); });
    es.addEventListener('tarefa', (e) => { try { aoTarefa(JSON.parse(e.data)); } catch { /* ignora */ } });
    es.addEventListener('error', () => {
      aoConexao?.('caiu');
      if (es.readyState === EventSource.CLOSED) { es.close(); setTimeout(abrir, Math.min(15000, 1000 * 2 ** tentativas++)); }
    });
  };
  abrir();
  return () => es?.close();
}
