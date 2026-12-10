// App do celular = MundoModelado Render Studio na rede Wi-Fi de casa.
//   node tools/voz.mjs servidor [--porta 8787]     (npm run app-celular)
//
// Antes, este servidor procurava a interface em tools/voz/app/, que não vem no kit (o empacotador a deixa de fora
// da versão celular), e abria uma página em branco. Agora a interface é o Render Studio (pasta web/), servido em
// modo rede com código de pareamento: o celular controla e ASSISTE; voz e render são processados NESTE computador.
//
// As rotas antigas que ainda servem para algo continuam aqui, em /api/voz/… (mesmo código de pareamento e a mesma
// fila de tarefas do Studio, para nunca rodar duas coisas pesadas ao mesmo tempo):
//   GET  /api/voz/info · /api/voz/vozes · /api/voz/historico · /api/voz/audio/<id>.(wav|mp3) · /api/voz/trabalho/<id>
//   POST /api/voz/narrar                 narração avulsa (fora de projeto), guardada em .voz/historico/
//   DELETE /api/voz/historico/<id>
//   POST /api/voz/vozes/importar?nome=&autorizo=1&ext=   áudio de demonstração da voz personalizada (com autorização)
//   POST /api/voz/vozes/<voz>/treinar · GET /api/voz/vozes/<voz>/estado · DELETE /api/voz/vozes/<voz>
// As rotas de projeto (narrar, render, vídeo, capa) agora são as do Studio: /api/projetos/<nome>/…

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { lerConfigVoz, lerEnv } from './gerar.mjs';
import { listarVozes, importarAudio, apagarVoz, estadoTreino, applioInstalado, caminhosRvc } from './rvc.mjs';
import { iniciarRenderStudio, VOZES_KOKORO } from '../studio/servidor.mjs';

export function criarRotasVozLegadas(raiz) {
  const hist = path.join(raiz, '.voz', 'historico');
  const piper = path.join(raiz, '.voz', 'piper');
  const corpo = (req, limite) => new Promise((ok, falha) => { const partes = []; let n = 0; req.on('data', (d) => { n += d.length; if (n > limite) { falha(Object.assign(new Error('arquivo grande demais'), { status: 413 })); req.destroy(); } else partes.push(d); }); req.on('end', () => ok(Buffer.concat(partes))); });
  const historico = () => (fs.existsSync(hist) ? fs.readdirSync(hist).filter((f) => f.endsWith('.json')).map((f) => { try { return JSON.parse(fs.readFileSync(path.join(hist, f), 'utf8')); } catch { return null; } }).filter(Boolean).sort((a, b) => b.criado.localeCompare(a.criado)) : []);

  return async (req, res, url, caminho, { tarefas, json }) => {
    const p = caminho.replace(/^\/api\/voz\//, '/');
    const cfg = lerConfigVoz(raiz);
    const ocupado = () => (tarefas.ocupado() ? tarefas.atual.rotulo : null);

    if (p === '/info') return json(res, 200, {
      maquina: os.hostname(), onde: 'notebook', ocupado: ocupado(),
      vozGratis: fs.existsSync(path.join(raiz, '.voz', 'venv')), applio: applioInstalado(raiz), elevenlabs: !!process.env.ELEVENLABS_API_KEY,
      vozPadrao: cfg.provedor || null, piperNoCelular: fs.existsSync(path.join(piper, 'pt_BR-faber-medium.onnx')),
    });
    if (p === '/vozes') return json(res, 200, {
      locais: VOZES_KOKORO.map(([id, nome]) => ({ id: `kokoro:${id}`, nome, onde: 'notebook', tipo: 'pronta' })),
      personalizadas: listarVozes(raiz).map((v) => ({ id: `rvc:${v.voz}`, nome: v.voz, onde: 'notebook', tipo: 'personalizada', pronta: v.pronta, etapa: v.etapa, progresso: v.progresso, autorizada: v.autorizada, duracaoAudio: v.duracaoAudio })),
      externas: process.env.ELEVENLABS_API_KEY ? [{ id: 'elevenlabs:padrao', nome: 'ElevenLabs (voz paga)', onde: 'externo', tipo: 'externa' }] : [],
    });
    if (p === '/narrar' && req.method === 'POST') {
      let b;
      try { b = JSON.parse((await corpo(req, 1e6)).toString() || '{}'); } catch { return json(res, 400, { erro: 'JSON inválido.' }); }
      const texto = String(b.texto || '').trim();
      if (!texto) return json(res, 400, { erro: 'Escreva o texto da narração.' });
      if (texto.length > 4000) return json(res, 400, { erro: 'Texto muito longo (máx. 4000 letras por vez).' });
      const [tipo, nome] = String(b.voz || 'kokoro:pm_alex').split(':');
      if (!['kokoro', 'rvc', 'elevenlabs'].includes(tipo) || (nome && !/^[\w-]{1,64}$/.test(nome))) return json(res, 400, { erro: 'Voz inválida.' });
      if (tipo === 'elevenlabs' && !b.permitirExterno) return json(res, 409, { erro: 'Esta voz usa um serviço externo (ElevenLabs). Confirme no app para enviar o texto para fora.', precisaConfirmar: true });
      if (ocupado()) return json(res, 409, { erro: `O computador está ocupado: ${ocupado()}. Tente daqui a pouco.` });
      const id = crypto.randomBytes(5).toString('hex');
      const pastaRel = `projects/_celular_${id}`;
      const pasta = path.join(raiz, pastaRel);
      fs.mkdirSync(pasta, { recursive: true });
      fs.mkdirSync(hist, { recursive: true });
      fs.writeFileSync(path.join(pasta, 'narracao.txt'), texto + '\n');
      const args = ['gerar', pastaRel, '--provedor', tipo];
      if (tipo === 'kokoro') args.push('--voz', nome || 'pm_alex');
      if (tipo === 'rvc' && nome) args.push('--modelo', nome);
      const v = Number(b.velocidade);
      if (v >= 0.7 && v <= 1.3) args.push('--velocidade', String(v));
      const t = tarefas.iniciar({ tipo: 'voz', rotulo: `Narração avulsa (${tipo === 'rvc' ? `voz ${nome}` : nome || tipo})`, etapa: 'voz' }, async (ctx) => {
        try {
          await ctx.rodar('voz.mjs', args);
          const r = JSON.parse(fs.readFileSync(path.join(pasta, 'voz.json'), 'utf8'));
          const dest = path.join(hist, `${id}${path.extname(r.audio)}`);
          fs.copyFileSync(path.join(pasta, r.audio), dest);
          const item = { id, texto, voz: b.voz, onde: tipo === 'elevenlabs' ? 'externo' : 'notebook', duracao: r.duracao, arquivo: path.basename(dest), criado: new Date().toISOString(), velocidade: v || 1 };
          fs.writeFileSync(path.join(hist, `${id}.json`), JSON.stringify(item, null, 2));
          return { item };
        } finally { fs.rmSync(pasta, { recursive: true, force: true }); }
      });
      return json(res, 202, { id: t.id, onde: tipo === 'elevenlabs' ? 'externo' : 'notebook' });
    }
    const mTrab = p.match(/^\/trabalho\/([a-f0-9]+)$/);
    if (mTrab) { const t = tarefas.publica(); return t && t.id === mTrab[1] ? json(res, 200, t) : json(res, 404, { erro: 'trabalho não encontrado' }); }
    if (p === '/historico' && req.method === 'GET') return json(res, 200, historico());
    const mAud = p.match(/^\/audio\/([a-f0-9]+)\.(wav|mp3)$/);
    if (mAud) {
      const arq = path.join(hist, `${mAud[1]}.${mAud[2]}`);
      if (!fs.existsSync(arq)) return json(res, 404, { erro: 'não encontrado' });
      res.writeHead(200, { 'content-type': mAud[2] === 'wav' ? 'audio/wav' : 'audio/mpeg', 'content-length': fs.statSync(arq).size, 'content-disposition': `inline; filename="narracao_${mAud[1]}.${mAud[2]}"` });
      return fs.createReadStream(arq).pipe(res);
    }
    const mDelH = p.match(/^\/historico\/([a-f0-9]+)$/);
    if (mDelH && req.method === 'DELETE') { if (fs.existsSync(hist)) for (const f of fs.readdirSync(hist).filter((x) => x.startsWith(`${mDelH[1]}.`))) fs.rmSync(path.join(hist, f)); return json(res, 200, { apagado: mDelH[1] }); }

    // vozes personalizadas: importar (com autorização), treinar, apagar — nada acontece sem pedido explícito
    if (p === '/vozes/importar' && req.method === 'POST') {
      const nome = url.searchParams.get('nome');
      if (url.searchParams.get('autorizo') !== '1') return json(res, 400, { erro: 'Marque a declaração de que a voz é sua ou autorizada.' });
      const ext = (url.searchParams.get('ext') || 'mp3').replace(/[^a-z0-9]/gi, '').slice(0, 5);
      const tmp = path.join(raiz, '.voz', `upload_${Date.now()}.${ext}`);
      fs.mkdirSync(path.dirname(tmp), { recursive: true });
      fs.writeFileSync(tmp, await corpo(req, 200e6));
      try { const r = importarAudio(raiz, tmp, nome, { autorizo: true, quem: 'app do celular' }); return json(res, 200, { ...r, onde: 'notebook' }); } finally { fs.rmSync(tmp, { force: true }); }
    }
    const mTreino = p.match(/^\/vozes\/([a-z0-9_-]+)\/treinar$/i);
    if (mTreino && req.method === 'POST') {
      if (ocupado()) return json(res, 409, { erro: `O computador está ocupado: ${ocupado()}.` });
      let b = {};
      try { b = JSON.parse((await corpo(req, 1e5)).toString() || '{}'); } catch { /* padrão */ }
      const epocas = String(Math.min(300, Math.max(10, Number(b.epocas) || 60)));
      const t = tarefas.iniciar({ tipo: 'treino', rotulo: `Treino da voz ${mTreino[1]}`, etapa: 'voz' }, async (ctx) => { await ctx.rodar('voz.mjs', ['rvc', 'treinar', mTreino[1], '--epocas', epocas]); });
      return json(res, 202, { id: t.id, onde: 'notebook' });
    }
    const mEst = p.match(/^\/vozes\/([a-z0-9_-]+)\/estado$/i);
    if (mEst) return json(res, 200, estadoTreino(raiz, mEst[1]) || {});
    const mDelV = p.match(/^\/vozes\/([a-z0-9_-]+)$/i);
    if (mDelV && req.method === 'DELETE') return json(res, 200, apagarVoz(raiz, mDelV[1]));
    return json(res, 404, { erro: 'rota desconhecida' });
  };
}

export async function iniciarServidorVoz(raiz, { porta = 8787 } = {}) {
  lerEnv(raiz);
  const s = await iniciarRenderStudio(raiz, { porta, rede: true, rotasExtras: criarRotasVozLegadas(raiz) });
  const sair = () => { s.encerrar(); setTimeout(() => process.exit(0), 1500).unref(); };
  process.on('SIGINT', sair);
  process.on('SIGTERM', sair);
  return s.server;
}

// prepara o modelo de voz que roda DENTRO do celular (Piper pt-BR, ~63 MB, baixado uma vez para .voz/piper/)
export async function prepararPiper(raiz) {
  const dest = path.join(raiz, '.voz', 'piper');
  fs.mkdirSync(dest, { recursive: true });
  const base = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx';
  for (const [url, nome] of [[base, 'pt_BR-faber-medium.onnx'], [`${base}.json`, 'pt_BR-faber-medium.onnx.json']]) {
    const alvo = path.join(dest, nome);
    if (fs.existsSync(alvo) && fs.statSync(alvo).size > 1000) continue;
    console.log(`baixando ${nome}…`);
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Falha ao baixar ${nome} (${r.status}).`);
    fs.writeFileSync(alvo, Buffer.from(await r.arrayBuffer()));
  }
  return dest;
}
export { caminhosRvc };
