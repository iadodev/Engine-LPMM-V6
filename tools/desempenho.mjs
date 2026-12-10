// Mede o desempenho do motor num projeto (sem gravar vídeo): carregamento, tempo por quadro, chamadas de desenho,
// triângulos, memória e quantidade de objetos/personagens/partículas. Serve para comparar versões e perfis.
//
//   npm run desempenho -- projects/<nome>                       → resumo no terminal
//   opções: --quadros 60 | --w 540 --h 960 | --qualidade alta | --perfil economico|equilibrado|alto|ultra
//           --celular    (EMULAÇÃO de celular: CPU 4× mais lenta, tela 540×960, toque; não é um aparelho real)
//           --raiz <pasta de outro kit>  (mede outra versão do motor com o mesmo projeto, ex.: a V3)
//           --json arq.json  (grava o resultado para comparar depois)
//
// Tempo por quadro = renderAt(t) + leitura de 1 pixel (força a GPU/SwiftShader a terminar o quadro).

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { acharNavegador } from './navegador.mjs';

const aqui = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const valor = (n, p) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : p; };
const flag = (n) => args.includes(`--${n}`);
const comValor = ['quadros', 'w', 'h', 'qualidade', 'perfil', 'raiz', 'json', 'params'];
const projeto = args.find((a, i) => !a.startsWith('--') && !comValor.includes(args[i - 1]?.replace(/^--/, '')));
if (!projeto) { console.error('Uso: node tools/desempenho.mjs projects/<nome> [--quadros N] [--perfil X] [--celular] [--raiz pasta] [--json arq]'); process.exit(1); }

const raiz = path.resolve(valor('raiz', aqui));
const celular = flag('celular');
const W = Number(valor('w', celular ? 540 : 540));
const H = Number(valor('h', celular ? 960 : 960));
const N = Number(valor('quadros', 48));
const qualidade = valor('qualidade');
const perfil = valor('perfil');

// o projeto pode estar em outro kit (--raiz): copia o storyboard e os dados para lá, se faltar
const destProj = path.join(raiz, projeto);
if (!fs.existsSync(path.join(destProj, 'storyboard.json'))) {
  fs.mkdirSync(destProj, { recursive: true });
  for (const f of fs.readdirSync(path.join(aqui, projeto))) if (/\.(json|wav|mp3)$/.test(f)) fs.copyFileSync(path.join(aqui, projeto, f), path.join(destProj, f));
}

const { startServer } = await import(pathToFileURL(path.join(raiz, 'tools', 'serve.mjs')).href);
const { server, port } = await startServer(0);
const navegador = acharNavegador();
if (!navegador) { console.error('Sem navegador (Chrome/Chromium).'); process.exit(2); }
const browser = await puppeteer.launch({
  executablePath: navegador, headless: 'new',
  args: ['--no-sandbox', '--hide-scrollbars', '--mute-audio', '--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', `--window-size=${W},${H}`],
  defaultViewport: { width: W, height: H, deviceScaleFactor: 1, isMobile: celular, hasTouch: celular },
});
const fim = async (c) => { await browser.close().catch(() => {}); server.close(); process.exit(c); };

try {
  const page = await browser.newPage();
  if (celular) {
    const cdp = await page.createCDPSession();
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36');
  }
  // conta chamadas de desenho e triângulos direto no WebGL (funciona em qualquer versão do motor)
  await page.evaluateOnNewDocument(() => {
    window.__gl = { chamadas: 0, tris: 0 };
    const tri = (modo, n, inst = 1) => { if (modo === 4) window.__gl.tris += (n / 3) * inst; else if (modo === 5 || modo === 6) window.__gl.tris += Math.max(0, n - 2) * inst; };
    for (const P of [window.WebGL2RenderingContext?.prototype, window.WebGLRenderingContext?.prototype].filter(Boolean)) {
      const dA = P.drawArrays; const dE = P.drawElements; const dAI = P.drawArraysInstanced; const dEI = P.drawElementsInstanced;
      P.drawArrays = function (m, f, c) { window.__gl.chamadas++; tri(m, c); return dA.call(this, m, f, c); };
      P.drawElements = function (m, c, t, o) { window.__gl.chamadas++; tri(m, c); return dE.call(this, m, c, t, o); };
      if (dAI) P.drawArraysInstanced = function (m, f, c, i) { window.__gl.chamadas++; tri(m, c, i); return dAI.call(this, m, f, c, i); };
      if (dEI) P.drawElementsInstanced = function (m, c, t, o, i) { window.__gl.chamadas++; tri(m, c, i); return dEI.call(this, m, c, t, o, i); };
    }
  });
  const erros = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) erros.push(m.text()); });
  const q = new URLSearchParams({ projeto, render: '1', w: String(W), h: String(H) });
  if (qualidade) q.set('qualidade', qualidade);
  if (perfil) q.set('perfil', perfil);
  for (const [k, v] of new URLSearchParams(valor('params', ''))) q.set(k, v);
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${port}/engine/player.html?${q}`, { waitUntil: 'load' });
  await page.waitForFunction('window.__pronto === true || window.__erro', { timeout: 300000 });
  const carregamentoMs = Date.now() - t0;
  const erro = await page.evaluate('window.__erro');
  if (erro) throw new Error(erro);

  const r = await page.evaluate(async (N) => {
    const info = window.__info;
    const canvas = document.getElementById('tela');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    const px = new Uint8Array(4);
    // N instantes em ordem (como no render de verdade), espalhados pelas cenas
    const tempos = [];
    for (let i = 0; i < N; i++) tempos.push(Math.min(info.duracao - 0.01, ((i + 0.5) / N) * info.duracao));
    const quadros = [];
    for (const t of tempos) {
      window.__gl.chamadas = 0; window.__gl.tris = 0;
      const a = performance.now();
      window.renderAt(t);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      quadros.push({ t, ms: performance.now() - a, chamadas: window.__gl.chamadas, tris: window.__gl.tris });
      await new Promise((r) => setTimeout(r, 0));
    }
    // inventário da cena 3D
    const cenas = window.__debug.cenas();
    const scene = cenas.find((c) => c.grp?.parent)?.grp.parent;
    let malhas = 0; let instancias = 0; let personagens = 0; let particulas = 0; const geos = new Set(); const mats = new Set();
    scene?.traverse((o) => {
      if (o.name?.startsWith('personagem:')) personagens++;
      if (o.isMesh || o.isPoints || o.isLine) {
        malhas++; geos.add(o.geometry.uuid); for (const m of [].concat(o.material)) mats.add(m.uuid);
        if (o.isInstancedMesh) { instancias += o.count; if (o.frustumCulled === false && o.parent?.type !== 'Scene') particulas += o.count; }
      }
    });
    for (let k = 0; k < 3; k++) { window.gc?.(); await new Promise((r) => setTimeout(r, 50)); }
    const mem = performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null;
    return { info: { duracao: info.duracao, cenas: info.cenas.length }, quadros, malhas, instancias, personagens, geometrias: geos.size, materiais: mats.size, heapMB: mem, extra: window.__desempenho?.resumo?.() || null };
  }, N);
  const ms = r.quadros.map((x) => x.ms).sort((a, b) => a - b);
  const media = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
  const res = {
    projeto, raiz: path.relative(aqui, raiz) || '.', celularEmulado: celular, resolucao: `${W}x${H}`, qualidade: qualidade || null, perfil: perfil || null,
    carregamentoMs, cenas: r.info.cenas, duracao: r.info.duracao,
    quadroMedioMs: +media(ms).toFixed(1), quadroP95Ms: +ms[Math.floor(ms.length * 0.95)].toFixed(1), quadroMaxMs: +ms[ms.length - 1].toFixed(1),
    chamadasMedias: Math.round(media(r.quadros.map((x) => x.chamadas))), triangulosMedios: Math.round(media(r.quadros.map((x) => x.tris))),
    malhasNaMemoria: r.malhas, instancias: r.instancias, personagens: r.personagens, geometrias: r.geometrias, materiais: r.materiais,
    heapMB: r.heapMB ? +r.heapMB.toFixed(1) : null, extra: r.extra, erros: erros.slice(0, 5),
    porQuadro: r.quadros.map((x) => [+x.t.toFixed(2), Math.round(x.ms), x.chamadas, x.tris]), // [t, ms, desenhos, triângulos]
  };
  const jsonArq = valor('json');
  if (jsonArq) { fs.mkdirSync(path.dirname(path.resolve(jsonArq)), { recursive: true }); fs.writeFileSync(jsonArq, JSON.stringify(res, null, 2)); }
  console.log(`${projeto} [${res.raiz}] ${res.resolucao}${celular ? ' (celular emulado)' : ''}${perfil ? ` perfil=${perfil}` : ''}${qualidade ? ` qualidade=${qualidade}` : ''}`);
  console.log(`  carregamento ${carregamentoMs} ms · quadro médio ${res.quadroMedioMs} ms (p95 ${res.quadroP95Ms}, máx ${res.quadroMaxMs})`);
  console.log(`  ${res.chamadasMedias} chamadas de desenho/quadro · ${res.triangulosMedios} triângulos/quadro`);
  console.log(`  ${res.malhasNaMemoria} malhas na memória · ${res.geometrias} geometrias · ${res.materiais} materiais · ${res.personagens} personagens · heap ${res.heapMB} MB`);
  if (erros.length) console.log(`  erros na página: ${erros.slice(0, 3).join(' | ')}`);
  await fim(0);
} catch (e) {
  console.error(`Falhou: ${e.message}`);
  await fim(1);
}
