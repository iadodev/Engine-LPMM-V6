// Leitura dos projetos para o Render Studio: quais arquivos existem, se combinam entre si e o que falta
// antes de renderizar. Não muda nada no disco.
//
// Arquivos que a engine usa (nomes fixos, os mesmos de tools/voz.mjs, tools/esboco.mjs e tools/render.mjs):
//   narracao.txt          texto do roteiro (entrada da voz)                         obrigatório para gerar voz
//   narracao.falado.txt   texto como foi falado (números por extenso)               gerado pela voz
//   narracao.wav|.mp3     áudio da narração (o storyboard aponta em "audio")        opcional (sem ele: vídeo sem voz)
//   palavras.json         [{palavra, inicio, fim}] → legendas, boca, legendas.srt   gerado pela voz
//   frases.json           [{n, texto, inicio, fim}] → tempo das cenas               gerado pela voz (ou estimado pelo esboço)
//   voz.json              resumo da voz (provedor, áudio, duração)                  gerado pela voz
//   storyboard.json       as cenas                                                  obrigatório para renderizar
//   render/               previa.mp4, video.mp4, capa.png, legendas.srt, folha.jpg  saídas

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export const NOME_VALIDO = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
export const PLACEHOLDERS = ['GANCHO EM POUCAS PALAVRAS', 'PERGUNTA PARA COMENTAR?'];
export const SAIDAS = [
  ['render/video.mp4', 'video', 'Vídeo final (MP4)'],
  ['render/previa.mp4', 'previa', 'Prévia (MP4)'],
  ['render/capa.png', 'capa', 'Capa (PNG)'],
  ['render/legendas.srt', 'legendas', 'Legendas (SRT)'],
  ['render/folha.jpg', 'folha', 'Folha de conferência (JPG)'],
  ['postagem.md', 'texto', 'Texto de postagem'],
  ['storyboard.json', 'dados', 'Storyboard'],
  ['palavras.json', 'dados', 'Tempos das palavras'],
  ['frases.json', 'dados', 'Tempos das frases'],
  ['narracao.falado.txt', 'texto', 'Texto falado'],
  ['voz.json', 'dados', 'Resumo da voz'],
];

export function erroHttp(status, msg) { const e = new Error(msg); e.status = status; return e; }

export function pastaProjeto(raiz, nome) {
  if (!NOME_VALIDO.test(String(nome || ''))) throw erroHttp(400, 'Nome de projeto inválido.');
  const base = path.join(raiz, 'projects');
  const p = path.join(base, nome);
  if (!fs.existsSync(p) || !fs.statSync(p).isDirectory()) throw erroHttp(404, `O projeto "${nome}" não existe.`);
  return p;
}

// caminho de um arquivo DENTRO do projeto (bloqueia "..", caminhos absolutos e o cache do render)
export function arquivoDoProjeto(raiz, nome, rel) {
  const pasta = pastaProjeto(raiz, nome);
  const limpo = String(rel || '').replace(/\\/g, '/');
  if (!limpo || limpo.includes('\0') || path.isAbsolute(limpo) || limpo.split('/').some((x) => x === '..' || x.startsWith('.'))) throw erroHttp(400, 'Caminho de arquivo inválido.');
  const alvo = path.resolve(pasta, limpo);
  if (!alvo.startsWith(pasta + path.sep)) throw erroHttp(403, 'Fora da pasta do projeto.');
  if (/^render\/cache(\/|$)/.test(limpo)) throw erroHttp(403, 'Arquivos internos do cache não são servidos.');
  return alvo;
}

const lerJSON = (a) => { try { return { ok: true, v: JSON.parse(fs.readFileSync(a, 'utf8')) }; } catch (e) { return { ok: false, erro: e.message }; } };
const info = (a) => { try { const s = fs.statSync(a); return s.isFile() ? { tamanho: s.size, mtime: s.mtimeMs } : null; } catch { return null; } };

const cacheDur = new Map();
export function duracaoMidia(arq) {
  const st = info(arq);
  if (!st) return null;
  const k = `${arq}:${st.mtime}:${st.tamanho}`;
  if (cacheDur.has(k)) return cacheDur.get(k);
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', arq], { encoding: 'utf8', timeout: 20000 });
  const d = parseFloat(r.stdout);
  const v = Number.isFinite(d) ? +d.toFixed(2) : null;
  cacheDur.set(k, v);
  return v;
}

function tituloDe(pasta, nome) {
  const sb = lerJSON(path.join(pasta, 'storyboard.json'));
  if (sb.ok && sb.v?.titulo && sb.v.titulo !== nome) return String(sb.v.titulo);
  try {
    const ideia = fs.readFileSync(path.join(pasta, 'ideia.md'), 'utf8');
    const m = ideia.match(/^#\s+(.+)$/m);
    if (m && !/\{.*\}/.test(m[1])) return m[1].replace(/^Ideia:\s*/i, '').trim();
  } catch { /* sem ideia.md */ }
  return sb.ok && sb.v?.titulo ? String(sb.v.titulo) : nome;
}

export function listarProjetos(raiz) {
  const base = path.join(raiz, 'projects');
  if (!fs.existsSync(base)) return [];
  return fs.readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_') && !d.name.startsWith('.') && NOME_VALIDO.test(d.name))
    .map((d) => {
      const p = path.join(base, d.name);
      const mt = Math.max(...['storyboard.json', 'narracao.txt', 'render/video.mp4', 'render/previa.mp4'].map((f) => info(path.join(p, f))?.mtime || 0), fs.statSync(p).mtimeMs);
      return {
        nome: d.name,
        titulo: tituloDe(p, d.name),
        storyboard: fs.existsSync(path.join(p, 'storyboard.json')),
        audio: ['narracao.wav', 'narracao.mp3'].some((f) => fs.existsSync(path.join(p, f))),
        video: fs.existsSync(path.join(p, 'render', 'video.mp4')),
        previa: fs.existsSync(path.join(p, 'render', 'previa.mp4')),
        atualizado: mt,
      };
    })
    .sort((a, b) => b.atualizado - a.atualizado);
}

// qual arquivo de áudio a engine vai usar (mesma regra de tools/som/audio.mjs e tools/validar.mjs)
export function audioUsado(pasta, sb) {
  if (sb?.audio) return sb.audio;
  return fs.existsSync(path.join(pasta, 'narracao.wav')) ? 'narracao.wav' : null;
}

export function inspecionarProjeto(raiz, nome) {
  const pasta = pastaProjeto(raiz, nome);
  const P = (f) => path.join(pasta, f);
  const checagens = [];
  const add = (nivel, texto) => checagens.push({ nivel, texto });

  const narracao = fs.existsSync(P('narracao.txt')) ? fs.readFileSync(P('narracao.txt'), 'utf8') : null;
  const vozArq = lerJSON(P('voz.json'));
  const voz = vozArq.ok ? vozArq.v : null;
  const sbArq = fs.existsSync(P('storyboard.json')) ? lerJSON(P('storyboard.json')) : null;
  const sb = sbArq?.ok ? sbArq.v : null;
  const palArq = fs.existsSync(P('palavras.json')) ? lerJSON(P('palavras.json')) : null;
  const frArq = fs.existsSync(P('frases.json')) ? lerJSON(P('frases.json')) : null;
  const palavras = palArq?.ok && Array.isArray(palArq.v) ? palArq.v : null;
  const frases = frArq?.ok && Array.isArray(frArq.v) ? frArq.v : null;

  // áudio
  const audioNome = audioUsado(pasta, sb) || voz?.audio || null;
  const audioExiste = !!(audioNome && fs.existsSync(P(audioNome)));
  const audio = audioNome ? { arquivo: audioNome, existe: audioExiste, duracao: audioExiste ? duracaoMidia(P(audioNome)) : null, tamanho: info(P(audioNome))?.tamanho || null } : null;

  // ---- checagens de arquivos (o storyboard em si é conferido por tools/validar.mjs) ----
  if (narracao === null) add('aviso', 'Não há narracao.txt (o texto do roteiro).');
  else if (!narracao.trim()) add('aviso', 'narracao.txt está vazio: escreva o roteiro para gerar a voz.');
  if (palArq && !palArq.ok) add('erro', `palavras.json está corrompido (${palArq.erro}). Gere a voz de novo.`);
  if (frArq && !frArq.ok) add('erro', `frases.json está corrompido (${frArq.erro}). Gere a voz de novo.`);
  if (vozArq.ok === false && fs.existsSync(P('voz.json'))) add('aviso', 'voz.json está corrompido.');
  if (!audio) add('aviso', 'Sem narração gravada: o vídeo sairia só com música, efeitos e textos.');
  else if (!audioExiste) add('erro', `O storyboard aponta para o áudio "${audioNome}", que não existe. Gere ou importe a narração.`);
  else if (!audio.duracao) add('erro', `O áudio "${audioNome}" não pôde ser lido (arquivo vazio ou corrompido).`);
  if (audioExiste && audio.duracao && palavras?.length) {
    const fim = palavras[palavras.length - 1].fim;
    if (fim > audio.duracao + 0.6) add('erro', `palavras.json termina em ${fim.toFixed(1)} s, mas o áudio tem ${audio.duracao} s: os tempos são de outra narração. Gere a voz de novo.`);
  }
  if (palavras && !audioExiste) add('aviso', 'Há palavras.json mas nenhum áudio: as legendas apareceriam sem voz.');
  if (audioExiste && !palavras?.length) add('aviso', 'Há áudio, mas não há palavras.json: o vídeo sai sem legendas e sem legendas.srt.');
  if (voz?.tempos === 'estimados') add('aviso', 'Os tempos das palavras foram ESTIMADOS (áudio importado sem o Whisper): as legendas podem ficar um pouco fora do lugar.');
  if (voz && narracao !== null && voz.geradoEm && info(P('narracao.txt'))?.mtime > Date.parse(voz.geradoEm) + 2000) {
    const falado = fs.existsSync(P('narracao.falado.txt')) ? fs.readFileSync(P('narracao.falado.txt'), 'utf8') : '';
    // só avisa se o texto realmente mudou (comparando sem números/pontuação, que a normalização altera)
    const base = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
    if (base(narracao).slice(0, 4000) !== base(falado).slice(0, 4000)) add('aviso', 'O texto da narração mudou depois que a voz foi gerada: gere a voz de novo para o áudio e as legendas baterem.');
  }
  if (voz?.audio && sb?.audio && voz.audio !== sb.audio && fs.existsSync(P(voz.audio))) add('aviso', `A voz mais recente está em "${voz.audio}", mas o storyboard usa "${sb.audio}". A preparação ajusta isso.`);
  if (sbArq === null) add('erro', 'Ainda não há storyboard.json: faça a Preparação.');
  else if (!sbArq.ok) add('erro', `storyboard.json não é um JSON válido (${sbArq.erro}).`);
  else {
    if (!Array.isArray(sb.cenas) || !sb.cenas.length) add('erro', 'O storyboard não tem cenas.');
    const txt = JSON.stringify(sb);
    for (const ph of PLACEHOLDERS) if (txt.includes(ph)) add('aviso', `O storyboard ainda tem o texto provisório "${ph}" (vai aparecer no vídeo).`);
    if (Array.isArray(sb.cenas) && frases && sb.cenas.some((c) => [].concat(c.frases ?? c.frase ?? []).some((n) => n > frases.length))) add('aviso', 'Algumas cenas apontam para frases que não existem em frases.json (a narração mudou?). Recrie o esboço ou ajuste as cenas.');
  }

  const saidas = SAIDAS.map(([arquivo, tipo, rotulo]) => {
    const st = info(P(arquivo));
    return st ? { arquivo, tipo, rotulo, tamanho: st.tamanho, mtime: st.mtime, ...(/\.(mp4)$/.test(arquivo) ? { duracao: duracaoMidia(P(arquivo)) } : {}) } : null;
  }).filter(Boolean);

  return {
    nome,
    titulo: tituloDe(pasta, nome),
    pasta,
    narracao: narracao ?? '',
    voz,
    audio,
    palavras: palavras ? palavras.length : null,
    frases: frases ? frases.length : null,
    storyboard: sb ? { cenas: Array.isArray(sb.cenas) ? sb.cenas.length : 0, versao: sb.versao ?? 2, audio: sb.audio || null, esboco: Array.isArray(sb.cenas) && sb.cenas.some((c) => c.nota !== undefined) } : null,
    checagens,
    bloqueios: checagens.filter((c) => c.nivel === 'erro').length,
    saidas,
  };
}
