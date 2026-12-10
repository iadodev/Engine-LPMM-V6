// MundoModelado Render Studio — servidor local que controla a engine do kit pelo navegador.
//   node tools/render-studio.mjs [--porta 8787] [--rede]
//
// O que este servidor faz: guarda o roteiro, chama os comandos REAIS do kit (tools/voz.mjs, tools/esboco.mjs,
// tools/validar.mjs, tools/video.mjs) e mostra o progresso. Não tem engine 3D própria: o render é o de tools/render.mjs.
//
// Segurança:
//   - por padrão escuta só em 127.0.0.1 (este computador);
//   - "--rede" libera a rede local, mas cada aparelho precisa do código de pareamento (o mesmo de .voz/servidor.json);
//   - o cabeçalho Host é conferido (evita "DNS rebinding") e toda ação exige o cabeçalho X-Studio (evita outro site
//     disparar ações no seu computador);
//   - nenhuma rota executa comando livre: só os scripts fixos do kit, com nomes de projeto validados;
//   - arquivos só de dentro de web/ e de projects/<nome>/; .env e .voz nunca são servidos; chaves nunca saem do servidor.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { Tarefas, ETAPAS } from './tarefas.mjs';
import { listarProjetos, inspecionarProjeto, pastaProjeto, arquivoDoProjeto, audioUsado, erroHttp, NOME_VALIDO } from './projetos.mjs';
import { acharNavegador } from '../navegador.mjs';
import { lerEnv, lerConfigVoz } from '../voz/gerar.mjs';
import { caminhosVoz } from '../voz/instalar.mjs';
import { applioInstalado, listarVozes as listarVozesRvc } from '../voz/rvc.mjs';

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json',
  '.mp4': 'video/mp4', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.srt': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.ico': 'image/x-icon',
};
// vozes Kokoro em português (as que o kit instala); nada de vozes inventadas
export const VOZES_KOKORO = [['pf_dora', 'Dora (feminina)'], ['pm_alex', 'Alex (masculina)'], ['pm_santa', 'Santa (masculina)']];
const AUDIO_EXT = ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'oga', 'opus', 'flac', 'webm', 'mp4', 'wma', 'amr', '3gp'];

// erros do validador que são regras de QUALIDADE do canal (vídeo bem animado), não defeitos técnicos:
// com eles a engine renderiza, mas o kit não aprova o vídeo final
export const ERRO_QUALIDADE = /^(Densidade de animação baixa|Cena \d+: pouca animação|Estrutura tentativa_e_erro)/;
const separarErros = (erros = []) => ({ tecnicos: erros.filter((e) => !ERRO_QUALIDADE.test(e)), qualidade: erros.filter((e) => ERRO_QUALIDADE.test(e)) });
const lerValidacao = (saida) => { const i = saida.indexOf('{'); if (i < 0) throw new Error(saida.trim().split('\n').slice(-6).join('\n') || 'O validador não respondeu.'); return JSON.parse(saida.slice(i)); };

const temComando = (cmd) => { try { return spawnSync(cmd, ['-version'], { timeout: 10000, windowsHide: true }).status === 0; } catch { return false; } };
const ipsLocais = () => Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
const loopback = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);

export function codigoPareamento(raiz) {
  const arq = path.join(raiz, '.voz', 'servidor.json');
  let cfg = {};
  try { cfg = JSON.parse(fs.readFileSync(arq, 'utf8')); } catch { /* novo */ }
  if (!cfg.codigo) {
    const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    cfg.codigo = Array.from(crypto.randomBytes(6), (b) => letras[b % letras.length]).join('');
    fs.mkdirSync(path.dirname(arq), { recursive: true });
    fs.writeFileSync(arq, JSON.stringify(cfg, null, 2));
  }
  return cfg.codigo;
}

function iguais(a, b) {
  const x = Buffer.from(String(a || '')); const y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// ---------- o que cada provedor de voz precisa e se está pronto ----------
export function estadoVozes(raiz) {
  lerEnv(raiz);
  const cfg = lerConfigVoz(raiz);
  const c = caminhosVoz(raiz);
  const kokoroOk = fs.existsSync(c.py) && !!cfg.kokoro?.modelo && fs.existsSync(path.join(c.modelos, cfg.kokoro.modelo)) && fs.existsSync(path.join(c.modelos, cfg.kokoro.vozes || 'voices-v1.0.bin'));
  const chave = !!process.env.ELEVENLABS_API_KEY;
  const vozEleven = cfg.elevenlabs?.voiceId || process.env.ELEVENLABS_VOICE_ID || null;
  const applio = applioInstalado(raiz);
  let rvc = [];
  try { rvc = listarVozesRvc(raiz); } catch { rvc = []; }
  const prontas = rvc.filter((v) => v.pronta);
  return {
    padrao: cfg.provedor || null,
    provedores: [
      {
        id: 'kokoro', nome: 'Voz grátis (Kokoro)', onde: 'este computador', disponivel: kokoroOk,
        motivo: kokoroOk ? '' : 'Ainda não instalada. A instalação usa Python 3.9–3.12 e baixa cerca de 0,5 a 1 GB (modelo da voz + Whisper) para a pasta .voz/ do kit.',
        podeInstalar: !kokoroOk,
        vozes: VOZES_KOKORO.map(([id, nome]) => ({ id, nome })), vozPadrao: cfg.kokoro?.voz || 'pf_dora', velocidade: true,
      },
      {
        id: 'elevenlabs', nome: 'Voz paga (ElevenLabs)', onde: 'serviço externo (internet)', externo: true, disponivel: chave && !!vozEleven,
        motivo: !chave ? 'Falta a chave ELEVENLABS_API_KEY no arquivo .env do kit (veja docs/voz.md). A chave nunca aparece no painel.' : !vozEleven ? 'Chave encontrada, mas falta escolher a voz: use "Listar vozes da conta" ou rode npm run voz -- configurar-paga --voz <id>.' : '',
        chave, listarVozes: chave, vozes: vozEleven ? [{ id: vozEleven, nome: `Voz configurada (${vozEleven})` }] : [], vozPadrao: vozEleven, velocidade: true,
      },
      {
        id: 'rvc', nome: 'Voz personalizada (RVC)', onde: 'este computador', disponivel: applio && kokoroOk && prontas.length > 0,
        motivo: !applio ? 'O Applio não está instalado (npm run voz -- rvc instalar, ~2 GB; veja docs/voz-personalizada.md).' : !kokoroOk ? 'A voz personalizada parte da voz grátis (Kokoro), que não está instalada.' : !prontas.length ? 'Nenhuma voz personalizada treinada e pronta (o treino é feito pelo terminal, com autorização do dono da voz).' : '',
        vozes: prontas.map((v) => ({ id: v.voz, nome: v.voz })), vozPadrao: cfg.rvc?.modelo || prontas[0]?.voz || null, velocidade: true,
      },
    ],
  };
}

export function estadoSistema(raiz) {
  const nav = acharNavegador();
  const nodeMaior = Number(process.versions.node.split('.')[0]);
  const ffmpeg = temComando('ffmpeg');
  const ffprobe = temComando('ffprobe');
  const depsOk = fs.existsSync(path.join(raiz, 'node_modules', 'three')) && fs.existsSync(path.join(raiz, 'node_modules', 'puppeteer-core'));
  const itens = [
    { id: 'node', nome: 'Node.js', ok: nodeMaior >= 18, detalhe: `versão ${process.versions.node}${nodeMaior < 18 ? ' (precisa da 18 ou mais nova)' : ''}` },
    { id: 'deps', nome: 'Dependências (npm install)', ok: depsOk, detalhe: depsOk ? 'three e puppeteer-core instalados' : 'rode npm install na pasta do kit' },
    { id: 'ffmpeg', nome: 'FFmpeg / FFprobe', ok: ffmpeg && ffprobe, detalhe: ffmpeg && ffprobe ? 'encontrados' : `não encontrado: ${[!ffmpeg && 'ffmpeg', !ffprobe && 'ffprobe'].filter(Boolean).join(' e ')} (instale e deixe no PATH)` },
    { id: 'navegador', nome: 'Navegador para o render', ok: !!nav, detalhe: nav ? path.basename(nav) : 'Chrome, Edge, Brave ou Chromium não encontrado (ou defina CHROME_PATH)' },
  ];
  return { itens, podeRenderizar: itens.every((i) => i.ok), maquina: os.hostname(), sistema: `${os.platform()} ${os.arch()}`, nucleos: os.availableParallelism ? os.availableParallelism() : os.cpus().length, raiz, projetos: path.join(raiz, 'projects') };
}

// ---------- servidor ----------
export async function iniciarRenderStudio(raiz, { porta = 8787, rede = false, host = null, silencioso = false, rotasExtras = null } = {}) {
  lerEnv(raiz);
  const web = path.join(raiz, 'web');
  if (!fs.existsSync(path.join(web, 'index.html'))) throw new Error(`Interface não encontrada em ${web}. O kit está incompleto.`);
  const tarefas = new Tarefas(raiz);
  const codigo = rede ? codigoPareamento(raiz) : null;
  const ouvintes = new Set();
  const falhasPareamento = new Map();
  const ultimaValidacao = new Map(); // projeto → resultado do validar.mjs

  tarefas.on('mudou', (t) => { const dados = `event: tarefa\ndata: ${JSON.stringify(t)}\n\n`; for (const r of ouvintes) r.write(dados); });

  const json = (res, cod, obj, extra = {}) => {
    if (res.headersSent) return;
    res.writeHead(cod, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra });
    res.end(JSON.stringify(obj));
  };
  const corpo = (req, limite = 2e6) => new Promise((ok, falha) => {
    const partes = []; let n = 0;
    req.on('data', (d) => { n += d.length; if (n > limite) { falha(erroHttp(413, 'Conteúdo grande demais.')); req.destroy(); } else partes.push(d); });
    req.on('end', () => ok(Buffer.concat(partes)));
    req.on('error', falha);
  });
  const corpoJSON = async (req) => { const b = (await corpo(req)).toString(); if (!b.trim()) return {}; try { return JSON.parse(b); } catch { throw erroHttp(400, 'Pedido com JSON inválido.'); } };

  // envia arquivo com suporte a "Range" (o player do celular precisa para avançar o vídeo)
  const enviarArquivo = (req, res, arq, { baixar = false, nome = null } = {}) => {
    let st;
    try { st = fs.statSync(arq); } catch { return json(res, 404, { erro: 'Arquivo não encontrado.' }); }
    if (!st.isFile()) return json(res, 404, { erro: 'Arquivo não encontrado.' });
    const tipo = TIPOS[path.extname(arq).toLowerCase()] || 'application/octet-stream';
    const cab = { 'content-type': tipo, 'accept-ranges': 'bytes', 'cache-control': 'no-cache', 'last-modified': st.mtime.toUTCString(), 'x-content-type-options': 'nosniff' };
    if (baixar) cab['content-disposition'] = `attachment; filename="${(nome || path.basename(arq)).replace(/[^\w.-]/g, '_')}"`;
    const range = req.headers.range && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (range && st.size > 0) {
      let a = range[1] === '' ? st.size - Number(range[2]) : Number(range[1]);
      let b = range[1] === '' || range[2] === '' ? st.size - 1 : Number(range[2]);
      a = Math.max(0, a); b = Math.min(st.size - 1, b);
      if (a > b) { res.writeHead(416, { 'content-range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(206, { ...cab, 'content-range': `bytes ${a}-${b}/${st.size}`, 'content-length': b - a + 1 });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(arq, { start: a, end: b }).pipe(res);
    }
    res.writeHead(200, { ...cab, 'content-length': st.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(arq).pipe(res);
  };

  let portaReal = porta;
  const hostsPermitidos = () => {
    const nomes = ['localhost', '127.0.0.1', '[::1]'];
    if (rede) nomes.push(...ipsLocais(), os.hostname().toLowerCase(), `${os.hostname().toLowerCase()}.local`);
    return new Set(nomes.flatMap((n) => [n, `${n}:${portaReal}`]));
  };

  const autorizado = (req, url) => {
    if (!rede || loopback(req)) return true;
    const cookie = Object.fromEntries((req.headers.cookie || '').split(';').map((c) => c.trim().split('=')).filter((p) => p.length === 2));
    return iguais(cookie.mm_studio, codigo) || iguais(req.headers['x-codigo'], codigo) || iguais(url.searchParams.get('c'), codigo);
  };

  // ----- ações (cada uma vira uma tarefa com etapas reais) -----
  const rel = (nome) => `projects/${nome}`;

  const acaoVoz = (nome, b) => {
    const pasta = pastaProjeto(raiz, nome);
    const texto = fs.existsSync(path.join(pasta, 'narracao.txt')) ? fs.readFileSync(path.join(pasta, 'narracao.txt'), 'utf8').trim() : '';
    if (!texto) throw erroHttp(400, 'Escreva e salve o texto da narração antes de gerar a voz.');
    const est = estadoVozes(raiz).provedores.find((p) => p.id === b.provedor);
    if (!est) throw erroHttp(400, 'Escolha um provedor de voz.');
    if (!est.disponivel && !(b.provedor === 'elevenlabs' && est.chave && b.voz)) throw erroHttp(400, `${est.nome} indisponível: ${est.motivo}`);
    if (est.externo && b.permitirExterno !== true) throw erroHttp(409, 'Esta voz envia o texto para um serviço externo (ElevenLabs). Confirme para continuar.');
    if (b.provedor === 'elevenlabs' && texto.length > 4800) throw erroHttp(400, `O texto tem ${texto.length} caracteres; o ElevenLabs aceita ~4800 por vez.`);
    const args = ['gerar', rel(nome), '--provedor', b.provedor];
    if (b.voz) {
      if (!/^[\w-]{1,64}$/.test(String(b.voz))) throw erroHttp(400, 'Voz inválida.');
      if (b.provedor === 'kokoro' && !VOZES_KOKORO.some(([id]) => id === b.voz)) throw erroHttp(400, 'Essa voz não existe no Kokoro.');
      if (b.provedor === 'rvc' && !est.vozes.some((v) => v.id === b.voz)) throw erroHttp(400, 'Essa voz personalizada não está pronta.');
      args.push(b.provedor === 'rvc' ? '--modelo' : '--voz', String(b.voz));
    }
    if (b.velocidade !== undefined && b.velocidade !== null && b.velocidade !== '') {
      const v = Number(b.velocidade);
      if (!(v >= 0.7 && v <= 1.3)) throw erroHttp(400, 'Velocidade deve ficar entre 0,7 e 1,3.');
      args.push('--velocidade', String(v));
    }
    return tarefas.iniciar({ tipo: 'voz', projeto: nome, rotulo: `Gerando a voz de ${nome}`, etapa: 'voz' }, async (ctx) => {
      ctx.etapa('voz', est.externo ? 'enviando o texto ao ElevenLabs' : 'processando neste computador');
      await ctx.rodar('voz.mjs', args);
      return { voz: inspecionarProjeto(raiz, nome).voz };
    });
  };

  const acaoImportar = async (nome, req, url) => {
    const pasta = pastaProjeto(raiz, nome);
    const texto = fs.existsSync(path.join(pasta, 'narracao.txt')) ? fs.readFileSync(path.join(pasta, 'narracao.txt'), 'utf8').trim() : '';
    if (!texto) throw erroHttp(400, 'Escreva e salve o texto exato que foi falado no áudio antes de importar (as legendas saem dele).');
    if (tarefas.ocupado()) throw erroHttp(409, `Já existe uma tarefa em andamento: ${tarefas.atual.rotulo}.`);
    const ext = String(url.searchParams.get('ext') || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!AUDIO_EXT.includes(ext)) throw erroHttp(400, `Formato não aceito. Use: ${AUDIO_EXT.join(', ')}.`);
    const dir = path.join(raiz, '.studio', 'envios', `${nome}_${Date.now()}`);
    fs.mkdirSync(dir, { recursive: true });
    const original = String(url.searchParams.get('arquivo') || 'audio').replace(/\.[^.]*$/, '').normalize('NFD').replace(/[^\w-]+/g, '_').slice(0, 60) || 'audio';
    const tmp = path.join(dir, `${original}.${ext}`);
    let dados;
    try { dados = await corpo(req, 300e6); } catch (e) { fs.rmSync(dir, { recursive: true, force: true }); throw e; }
    if (dados.length < 1000) { fs.rmSync(dir, { recursive: true, force: true }); throw erroHttp(400, 'O arquivo enviado está vazio.'); }
    fs.writeFileSync(tmp, dados);
    try {
      return tarefas.iniciar({ tipo: 'voz', projeto: nome, rotulo: `Importando o áudio de ${nome}`, etapa: 'voz' }, async (ctx) => {
        try { await ctx.rodar('voz.mjs', ['importar', rel(nome), tmp]); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
        return { voz: inspecionarProjeto(raiz, nome).voz };
      });
    } catch (e) { fs.rmSync(dir, { recursive: true, force: true }); throw e; }
  };

  const acaoPreparar = (nome, b) => {
    const pasta = pastaProjeto(raiz, nome);
    const ESTRUTURAS = ['', 'tentativa_e_erro'];
    const lim = (s, n) => String(s ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, n);
    const opc = {
      recriar: b.recriar === true, v3: b.v3 !== false,
      estrutura: ESTRUTURAS.includes(b.estrutura ?? '') ? (b.estrutura ?? '') : null,
      fundo: lim(b.fundo, 40) || 'auto', narrador: lim(b.narrador, 40), musica: lim(b.musica, 40),
      tituloTela: lim(b.tituloTela, 80), pergunta: lim(b.pergunta, 120),
    };
    if (opc.estrutura === null) throw erroHttp(400, 'Estrutura inválida.');
    for (const k of ['fundo', 'narrador', 'musica']) if (opc[k] && !/^[a-z0-9_]+$/i.test(opc[k])) throw erroHttp(400, `Valor inválido em ${k}.`);
    return tarefas.iniciar({ tipo: 'preparar', projeto: nome, rotulo: `Preparando ${nome}`, etapa: 'preparando' }, async (ctx) => {
      ctx.etapa('preparando', 'conferindo os arquivos do projeto');
      const antes = inspecionarProjeto(raiz, nome);
      const graves = antes.checagens.filter((c) => c.nivel === 'erro' && !/storyboard/i.test(c.texto));
      if (graves.length) throw new Error(graves.map((c) => c.texto).join('\n'));
      const sbArq = path.join(pasta, 'storyboard.json');
      const existe = fs.existsSync(sbArq);
      const audioVoz = antes.voz?.audio && fs.existsSync(path.join(pasta, antes.voz.audio)) ? antes.voz.audio : (antes.audio?.existe ? antes.audio.arquivo : null);
      ctx.checar();
      if (!existe || opc.recriar) {
        ctx.etapa('storyboard', existe ? 'recriando o esboço (o anterior fica em storyboard.anterior.json)' : 'criando o esboço: uma cena por frase da narração');
        if (existe) fs.copyFileSync(sbArq, path.join(pasta, 'storyboard.anterior.json'));
        const args = [rel(nome)];
        if (existe) args.push('--forcar');
        if (opc.v3) args.push('--v3');
        if (opc.estrutura) args.push('--estrutura', opc.estrutura);
        args.push('--fundo', opc.fundo);
        if (opc.narrador) args.push('--narrador', opc.narrador);
        if (opc.musica) args.push('--musica', opc.musica);
        args.push('--titulo-tela', opc.tituloTela, '--pergunta', opc.pergunta);
        if (audioVoz) args.push('--audio', audioVoz);
        await ctx.rodar('esboco.mjs', args);
      } else {
        ctx.etapa('storyboard', 'storyboard existente mantido (as cenas não são alteradas)');
        // única mudança permitida num storyboard existente: apontar "audio" para a narração que existe de fato
        const sb = JSON.parse(fs.readFileSync(sbArq, 'utf8'));
        const atual = sb.audio && fs.existsSync(path.join(pasta, sb.audio)) ? sb.audio : null;
        if (audioVoz && (!atual || (antes.voz?.audio === audioVoz && atual !== audioVoz))) {
          sb.audio = audioVoz;
          fs.writeFileSync(sbArq, JSON.stringify(sb, null, 1));
          ctx.log(`storyboard.json: "audio" agora aponta para ${audioVoz}`);
        }
      }
      ctx.checar();
      ctx.etapa('validando', 'tools/validar.mjs --corrigir (consertos mecânicos)');
      const r = await ctx.rodar('validar.mjs', [rel(nome), '--corrigir', '--json'], { aceitarCodigos: [0, 1] });
      const val = lerValidacao(r.saida);
      ultimaValidacao.set(nome, { ...val, em: Date.now() });
      return conclusaoValidacao(val);
    });
  };
  // erro técnico → a tarefa falha; só regras de qualidade → termina "com pendências" (prévia de rascunho possível)
  const conclusaoValidacao = (val) => {
    if (val.ok) return { validacao: val };
    const { tecnicos, qualidade } = separarErros(val.erros);
    if (tecnicos.length) throw new Error(`O storyboard tem ${tecnicos.length} erro(s) técnico(s):\n- ${tecnicos.join('\n- ')}`);
    return { validacao: val, pendente: true, pendencias: qualidade };
  };

  const acaoValidar = (nome) => {
    pastaProjeto(raiz, nome);
    if (!fs.existsSync(path.join(raiz, rel(nome), 'storyboard.json'))) throw erroHttp(400, 'Ainda não há storyboard.json: faça a Preparação.');
    return tarefas.iniciar({ tipo: 'validar', projeto: nome, rotulo: `Validando ${nome}`, etapa: 'validando' }, async (ctx) => {
      ctx.etapa('validando', 'tools/validar.mjs (sem alterar nada)');
      const r = await ctx.rodar('validar.mjs', [rel(nome), '--json'], { aceitarCodigos: [0, 1] });
      const val = lerValidacao(r.saida);
      ultimaValidacao.set(nome, { ...val, em: Date.now() });
      return conclusaoValidacao(val);
    });
  };

  const acaoRender = (nome, b) => {
    const pasta = pastaProjeto(raiz, nome);
    const sis = estadoSistema(raiz);
    if (!sis.podeRenderizar) throw erroHttp(400, `Não dá para renderizar ainda: ${sis.itens.filter((i) => !i.ok).map((i) => `${i.nome} — ${i.detalhe}`).join('; ')}`);
    const insp = inspecionarProjeto(raiz, nome);
    if (insp.bloqueios) throw erroHttp(400, `Resolva antes de renderizar:\n- ${insp.checagens.filter((c) => c.nivel === 'erro').map((c) => c.texto).join('\n- ')}`);
    const previa = b.modo !== 'final';
    const QUAL = ['basica', 'media', 'alta', 'maxima'];
    if (b.qualidade && !QUAL.includes(b.qualidade)) throw erroHttp(400, 'Qualidade inválida.');
    if (tarefas.ocupado()) throw erroHttp(409, `Já existe uma tarefa em andamento: ${tarefas.atual.rotulo}. Espere terminar ou cancele.`);
    // mesma validação que o tools/video.mjs faz (com os consertos mecânicos), para decidir ANTES de abrir o navegador
    const v = spawnSync(process.execPath, [path.join(raiz, 'tools', 'validar.mjs'), rel(nome), '--corrigir', '--json'], { cwd: raiz, encoding: 'utf8', timeout: 120000 });
    const val = lerValidacao(`${v.stdout || ''}${v.stderr || ''}`);
    ultimaValidacao.set(nome, { ...val, em: Date.now() });
    const { tecnicos, qualidade } = separarErros(val.erros);
    if (tecnicos.length) throw erroHttp(400, `O storyboard tem erro(s) técnico(s):\n- ${tecnicos.join('\n- ')}`);
    const rascunho = !val.ok;
    if (rascunho && !previa) throw Object.assign(erroHttp(400, `O vídeo final só sai com o storyboard aprovado pelo validador. Falta:\n- ${qualidade.join('\n- ')}\nPreencha as cenas em storyboard.json (receitas, objetos, ações) ou peça ao agente; depois valide de novo.`), { dados: { qualidade } });
    // não é erro: o painel pergunta se quer a prévia de rascunho (nenhuma tarefa é iniciada)
    if (rascunho && b.rascunho !== true) return { precisaRascunho: true, qualidade, erro: `O storyboard ainda não passa nas regras de qualidade do kit:\n- ${qualidade.join('\n- ')}` };
    const args = [rel(nome), '--previa'];
    if (!previa) args.pop();
    if (b.qualidade) args.push('--qualidade', b.qualidade);
    return tarefas.iniciar({ tipo: previa ? 'previa' : 'final', projeto: nome, rotulo: `${previa ? (rascunho ? 'Prévia de rascunho' : 'Prévia') : 'Vídeo final'} de ${nome}`, etapa: 'preparando' }, async (ctx) => {
      ctx.etapa('preparando', 'abrindo o projeto');
      // rascunho: o render real (tools/render.mjs) sem a aprovação de qualidade; o vídeo final nunca passa por aqui
      try {
        if (rascunho) { ctx.etapa('validando', 'sem erros técnicos; regras de qualidade pendentes (rascunho)'); await ctx.rodar('render.mjs', args); }
        else await ctx.rodar('video.mjs', args);
      } catch (e) {
        // interrompido ou com falha: apaga só os pedaços provisórios (os prontos ficam no cache; o vídeo anterior fica intacto)
        await new Promise((ok) => setTimeout(ok, 1500));
        for (const d of [path.join(pasta, 'render'), path.join(pasta, 'render', 'cache')]) {
          try { for (const f of fs.readdirSync(d)) if (/\.(tmp|parcial)\.mp4$/.test(f)) fs.rmSync(path.join(d, f), { force: true }); } catch { /* pasta ainda não existe */ }
        }
        if (!e.cancelada && /navegador|Chrome|Chromium|browser|Target closed|Protocol error/i.test(e.message)) e.message += '\n(O navegador do render falhou. Feche outros programas pesados e tente de novo; se repetir, defina CHROME_PATH para outro Chrome/Edge.)';
        if (!e.cancelada && /ffmpeg/i.test(e.message)) e.message += '\n(O FFmpeg falhou. Confira se há espaço em disco e se o ffmpeg do PATH funciona: ffmpeg -version.)';
        throw e;
      }
      const alvo = previa ? 'render/previa.mp4' : 'render/video.mp4';
      if (!fs.existsSync(path.join(pasta, alvo))) throw new Error(`O render terminou, mas ${alvo} não foi criado.`);
      return { saidas: inspecionarProjeto(raiz, nome).saidas, arquivo: alvo, rascunho };
    });
  };

  const acaoInstalarVoz = (b) => {
    if (b.confirmo !== true) throw erroHttp(400, 'Confirme o download (cerca de 0,5 a 1 GB) para instalar a voz grátis.');
    return tarefas.iniciar({ tipo: 'instalar', rotulo: 'Instalando a voz grátis (Kokoro + Whisper)', etapa: 'instalando' }, async (ctx) => {
      ctx.etapa('instalando', 'baixando e testando (o terminal do kit mostra o mesmo log)');
      await ctx.rodar('voz.mjs', ['instalar']);
      return { vozes: estadoVozes(raiz) };
    });
  };

  const abrirPasta = (req, nome) => {
    const pasta = pastaProjeto(raiz, nome);
    if (!loopback(req)) throw erroHttp(403, `A pasta fica no computador que roda o Render Studio: ${pasta}`);
    if (process.platform === 'linux' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) return { aberto: false, pasta, motivo: 'Este computador não tem área de trabalho gráfica (servidor/nuvem). Use o caminho mostrado.' };
    const cmd = process.platform === 'win32' ? 'explorer' : process.platform === 'darwin' ? 'open' : 'xdg-open';
    try { const p = spawn(cmd, [pasta], { detached: true, stdio: 'ignore', windowsHide: false }); p.on('error', () => {}); p.unref(); } catch (e) { return { aberto: false, pasta, motivo: e.message }; }
    return { aberto: true, pasta };
  };

  const server = http.createServer(async (req, res) => {
    let url;
    try { url = new URL(req.url, 'http://studio'); } catch { return json(res, 400, { erro: 'Endereço inválido.' }); }
    try {
      // 1) Host conhecido (bloqueia páginas maliciosas que apontam um domínio para 127.0.0.1)
      const hostHdr = String(req.headers.host || '').toLowerCase();
      if (!hostsPermitidos().has(hostHdr)) return json(res, 403, { erro: 'Host não permitido.' });
      let p;
      try { p = decodeURIComponent(url.pathname); } catch { return json(res, 400, { erro: 'Endereço inválido.' }); }

      // 2) pareamento (só no modo rede, para aparelhos que não são este computador)
      if (p === '/api/parear' && req.method === 'POST') {
        if (!rede) return json(res, 200, { ok: true, local: true });
        const ip = req.socket.remoteAddress;
        const f = falhasPareamento.get(ip) || { n: 0, t: Date.now() };
        if (Date.now() - f.t > 60000) { f.n = 0; f.t = Date.now(); }
        if (f.n >= 8) return json(res, 429, { erro: 'Muitas tentativas. Espere um minuto.' });
        const b = await corpoJSON(req);
        if (!iguais(String(b.codigo || '').trim().toUpperCase(), codigo)) { f.n++; falhasPareamento.set(ip, f); return json(res, 401, { erro: 'Código errado. Veja o código no terminal do computador.' }); }
        return json(res, 200, { ok: true }, { 'set-cookie': `mm_studio=${codigo}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000` });
      }
      if (rede && url.searchParams.get('c') && !p.startsWith('/api/') && autorizado(req, url)) {
        // abriu o endereço com ?c=CÓDIGO: grava o cookie e limpa o endereço
        res.writeHead(302, { location: '/', 'set-cookie': `mm_studio=${codigo}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000` });
        return res.end();
      }

      // 3) interface (arquivos de web/)
      if (!p.startsWith('/api/')) {
        if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { erro: 'Método não permitido.' });
        const alvo = path.resolve(web, `.${path.sep}${p === '/' ? 'index.html' : p}`);
        if (!alvo.startsWith(web + path.sep)) return json(res, 403, { erro: 'Proibido.' });
        return enviarArquivo(req, res, alvo);
      }

      const ok = autorizado(req, url);
      if (p === '/api/sessao') return json(res, 200, { autorizado: ok, rede, local: loopback(req) });
      if (!ok) return json(res, 401, { erro: 'Este aparelho ainda não foi pareado. Digite o código mostrado no computador.', precisaParear: true });

      // 4) ações exigem cabeçalho próprio (outro site não consegue enviar sem permissão do servidor)
      const muda = !['GET', 'HEAD'].includes(req.method);
      if (muda) {
        if (req.headers['x-studio'] !== '1') return json(res, 403, { erro: 'Pedido recusado (falta o cabeçalho do Render Studio).' });
        const origem = req.headers.origin;
        if (origem) { let h = ''; try { h = new URL(origem).host.toLowerCase(); } catch { /* inválida */ } if (!hostsPermitidos().has(h)) return json(res, 403, { erro: 'Origem não permitida.' }); }
      }

      // ---- rotas extras (API antiga do app do celular: tools/voz/servidor.mjs) ----
      if (rotasExtras && p.startsWith('/api/voz/')) { const feito = await rotasExtras(req, res, url, p, { tarefas, json }); if (feito !== false) return; }

      // ---- leitura ----
      if (p === '/api/sistema' && req.method === 'GET') return json(res, 200, { ...estadoSistema(raiz), rede, etapas: ETAPAS });
      if (p === '/api/vozes' && req.method === 'GET') return json(res, 200, estadoVozes(raiz));
      if (p === '/api/vozes/elevenlabs' && req.method === 'GET') {
        if (!process.env.ELEVENLABS_API_KEY) return json(res, 400, { erro: 'Sem chave ELEVENLABS_API_KEY no .env.' });
        const { listarVozes } = await import('../voz/elevenlabs.mjs');
        return json(res, 200, { vozes: await listarVozes(process.env.ELEVENLABS_API_KEY) });
      }
      if (p === '/api/opcoes' && req.method === 'GET') {
        const { FUNDOS_NOMES } = await import('../../engine/fundos.js');
        const { ESTILOS } = await import('../som/musica.mjs');
        const { PRESET_NAMES } = await import('../../assets/index.js');
        let canal = {};
        try { canal = JSON.parse(fs.readFileSync(path.join(raiz, 'config', 'canal.json'), 'utf8')); } catch { /* sem canal */ }
        return json(res, 200, { fundos: FUNDOS_NOMES, musicas: Object.keys(ESTILOS), personagens: PRESET_NAMES, canal: { nome: canal.nome || null, handle: canal.handle || null, narrador: canal.elenco?.principal || canal.protagonista || 'mundinho', musica: canal.musica || 'alegre', estrutura: canal.estrutura || '' } });
      }
      if (p === '/api/tarefa' && req.method === 'GET') return json(res, 200, { tarefa: tarefas.publica() });
      if (p === '/api/eventos' && req.method === 'GET') {
        res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive', 'x-accel-buffering': 'no' });
        res.write('retry: 2000\n\n');
        res.write(`event: tarefa\ndata: ${JSON.stringify(tarefas.publica())}\n\n`);
        ouvintes.add(res);
        const pulso = setInterval(() => res.write(': ok\n\n'), 15000);
        req.on('close', () => { clearInterval(pulso); ouvintes.delete(res); });
        return;
      }
      if (p === '/api/projetos' && req.method === 'GET') return json(res, 200, { projetos: listarProjetos(raiz), pasta: path.join(raiz, 'projects') });

      // ---- criar projeto (usa tools/novo-projeto.mjs) ----
      if (p === '/api/projetos' && req.method === 'POST') {
        const b = await corpoJSON(req);
        const titulo = String(b.titulo || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 120);
        if (!titulo) return json(res, 400, { erro: 'Informe o título do vídeo.' });
        const r = spawnSync(process.execPath, [path.join(raiz, 'tools', 'novo-projeto.mjs'), titulo], { cwd: raiz, encoding: 'utf8', timeout: 30000 });
        const m = `${r.stdout}${r.stderr}`.match(/projects\/([a-z0-9-]+)/);
        if (r.status !== 0) return json(res, m ? 409 : 500, { erro: (r.stderr || r.stdout).trim() || 'Não consegui criar o projeto.', nome: m?.[1] });
        const nome = m[1];
        if (typeof b.narracao === 'string' && b.narracao.trim()) fs.writeFileSync(path.join(raiz, 'projects', nome, 'narracao.txt'), b.narracao.replace(/\r\n/g, '\n').trim() + '\n', 'utf8');
        return json(res, 201, { nome, projeto: inspecionarProjeto(raiz, nome) });
      }

      const mp = p.match(/^\/api\/projetos\/([^/]+)(?:\/(.+))?$/);
      if (mp) {
        const nome = mp[1];
        const sub = mp[2] || '';
        if (!NOME_VALIDO.test(nome)) return json(res, 400, { erro: 'Nome de projeto inválido.' });
        if (!sub && req.method === 'GET') return json(res, 200, { ...inspecionarProjeto(raiz, nome), validacao: ultimaValidacao.get(nome) || null });
        if (sub === 'narracao' && req.method === 'PUT') {
          const pasta = pastaProjeto(raiz, nome);
          if (tarefas.ocupado() && tarefas.atual.projeto === nome) return json(res, 409, { erro: 'Espere a tarefa deste projeto terminar para mudar o texto.' });
          const b = await corpoJSON(req);
          if (typeof b.texto !== 'string') return json(res, 400, { erro: 'Texto ausente.' });
          if (b.texto.length > 20000) return json(res, 400, { erro: 'Texto longo demais (máx. 20 000 caracteres).' });
          const arq = path.join(pasta, 'narracao.txt');
          const tmp = `${arq}.salvando`;
          fs.writeFileSync(tmp, b.texto.replace(/\r\n/g, '\n').trim() + '\n', 'utf8');
          fs.renameSync(tmp, arq);
          return json(res, 200, inspecionarProjeto(raiz, nome));
        }
        if (sub === 'voz' && req.method === 'POST') return json(res, 202, { tarefa: acaoVoz(nome, await corpoJSON(req)) });
        if (sub === 'importar-audio' && req.method === 'POST') return json(res, 202, { tarefa: await acaoImportar(nome, req, url) });
        if (sub === 'preparar' && req.method === 'POST') return json(res, 202, { tarefa: acaoPreparar(nome, await corpoJSON(req)) });
        if (sub === 'validar' && req.method === 'POST') return json(res, 202, { tarefa: acaoValidar(nome) });
        if (sub === 'render' && req.method === 'POST') { const r = acaoRender(nome, await corpoJSON(req)); return r.precisaRascunho ? json(res, 200, r) : json(res, 202, { tarefa: r }); }
        if (sub === 'abrir-pasta' && req.method === 'POST') return json(res, 200, abrirPasta(req, nome));
        const ma = sub.match(/^arquivo\/(.+)$/);
        if (ma && (req.method === 'GET' || req.method === 'HEAD')) {
          const alvo = arquivoDoProjeto(raiz, nome, ma[1]);
          return enviarArquivo(req, res, alvo, { baixar: url.searchParams.get('baixar') === '1', nome: `${nome}_${path.basename(alvo)}` });
        }
        return json(res, 404, { erro: 'Rota desconhecida.' });
      }
      if (p === '/api/tarefa/cancelar' && req.method === 'POST') return json(res, 200, { cancelada: tarefas.cancelar(), tarefa: tarefas.publica() });
      if (p === '/api/voz-gratis/instalar' && req.method === 'POST') return json(res, 202, { tarefa: acaoInstalarVoz(await corpoJSON(req)) });
      return json(res, 404, { erro: 'Rota desconhecida.' });
    } catch (e) {
      if (!e.status) console.error('[studio]', e);
      return json(res, e.status || 500, { erro: e.message || 'Erro interno.', ...(e.dados || {}) });
    }
  });
  server.requestTimeout = 0; // envios de áudio grandes e o canal de eventos ficam abertos

  // porta: a pedida; se estiver ocupada, a próxima livre (até +20); por fim, qualquer uma
  const escuta = host || (rede ? '0.0.0.0' : '127.0.0.1');
  const tentar = (pt) => new Promise((ok, falha) => {
    const erro = (e) => { server.off('listening', pronto); falha(e); };
    const pronto = () => { server.off('error', erro); ok(server.address().port); };
    server.once('error', erro);
    server.once('listening', pronto);
    server.listen(pt, escuta);
  });
  let usada = null;
  for (const pt of [...Array.from({ length: 21 }, (_, i) => porta + i), 0]) {
    try { usada = await tentar(pt); break; } catch (e) { if (e.code !== 'EADDRINUSE' && e.code !== 'EACCES') throw e; }
  }
  portaReal = usada;
  const enderecos = { local: `http://localhost:${usada}/`, rede: rede ? ipsLocais().map((ip) => `http://${ip}:${usada}/?c=${codigo}`) : [] };
  if (!silencioso) {
    console.log('\nMundoModelado Render Studio');
    if (usada !== porta) console.log(`(a porta ${porta} estava ocupada; usando ${usada})`);
    console.log(`  Neste computador: ${enderecos.local}`);
    if (rede) {
      for (const e of enderecos.rede) console.log(`  Na rede local:    ${e}`);
      console.log(`  Código de pareamento: ${codigo}   (para trocar, apague .voz/servidor.json)`);
    } else console.log('  Só este computador acessa. Para abrir no celular (mesma rede Wi-Fi): npm run studio -- --rede');
    console.log('  O processamento (voz e render) acontece NESTE computador. Ctrl+C desliga.\n');
  }
  const encerrar = () => { tarefas.cancelar(); for (const r of ouvintes) r.end(); server.close(); };
  return { server, porta: usada, enderecos, tarefas, codigo, encerrar };
}
