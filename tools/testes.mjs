// Bateria de testes da V4 no navegador (Chromium sem janela). Complementa o `npm run check` (que testa sem navegador).
//   npm run testes                      → tudo (≈ 10–20 min sem placa de vídeo)
//   npm run testes -- cenarios memoria  → só esses grupos: capacidade, cenarios, memoria, adaptativo, celular, estresse, antigos, rotulos e inspetor (V5)
//   opções: --rapido (menos quadros) · --v3 ../pasta-do-kit-v3 (compara o estresse e os projetos antigos com a V3)
// Resultado: tests/resultados-v4.json (números de cada teste) + resumo no terminal.
// IMPORTANTE: sem placa de vídeo o navegador desenha com SwiftShader (CPU) e o "celular" é EMULADO (tela, toque, CPU 4× mais lenta);
// os números servem para comparar versões e perfis entre si, não são medições de aparelhos reais.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { acharNavegador } from './navegador.mjs';
import { startServer } from './serve.mjs';
import { FUNDOS_NOMES, FUNDOS_V4_NOMES } from '../engine/fundos.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const valor = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : null; };
const rapido = args.includes('--rapido');
const raizV3 = valor('v3') ? path.resolve(valor('v3')) : null;
const GRUPOS = ['capacidade', 'cenarios', 'memoria', 'adaptativo', 'celular', 'estresse', 'antigos', 'rotulos', 'inspetor'];
const pedidos = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--v3');
const roda = (g) => !pedidos.length || pedidos.includes(g);
const saida = path.join(raiz, 'tests', 'resultados-v4.json');
const resultados = fs.existsSync(saida) ? JSON.parse(fs.readFileSync(saida, 'utf8')) : {};
let falhas = 0;
const ok = (m) => console.log(`  ✓ ${m}`);
const falha = (m) => { falhas++; console.log(`  ✗ ${m}`); };
const projetosTemp = [];
process.on('exit', () => { for (const p of projetosTemp) fs.rmSync(p, { recursive: true, force: true }); });
const criarProjeto = (nome, sb) => {
  const p = path.join('projects', nome);
  fs.mkdirSync(path.join(raiz, p), { recursive: true });
  fs.writeFileSync(path.join(raiz, p, 'storyboard.json'), JSON.stringify(sb));
  projetosTemp.push(path.join(raiz, p));
  return p;
};

// ---------- navegador ----------
const navegador = acharNavegador();
if (!navegador) { console.error('Sem navegador (Chrome/Chromium): os testes precisam de um.'); process.exit(2); }
const { server, port } = await startServer(0);
async function abrir(projeto, { params = {}, W = 270, H = 480, celular = false, render = true } = {}) {
  const browser = await puppeteer.launch({
    executablePath: navegador, headless: 'new',
    args: ['--no-sandbox', '--hide-scrollbars', '--mute-audio', '--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc',
      '--disable-background-timer-throttling', '--disable-renderer-backgrounding', `--window-size=${W},${H + (render ? 0 : 120)}`],
    defaultViewport: { width: W, height: H + (render ? 0 : 120), deviceScaleFactor: 1, isMobile: celular, hasTouch: celular },
  });
  const page = await browser.newPage();
  if (celular) {
    const cdp = await page.createCDPSession();
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36');
    // celular de entrada (4 núcleos, 4 GB): sem isso o "celular" herda os núcleos e a memória do PC e o teste depende da máquina
    await page.evaluateOnNewDocument(() => { Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 4 }); });
  }
  const erros = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) erros.push(m.text()); });
  page.on('pageerror', (e) => erros.push(String(e.message || e)));
  const q = new URLSearchParams({ projeto, w: String(W), h: String(H), ...(render ? { render: '1' } : {}), ...params });
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${port}/engine/player.html?${q}`, { waitUntil: 'load' });
  await page.waitForFunction('window.__pronto === true || window.__erro', { timeout: 600000 });
  const erro = await page.evaluate('window.__erro');
  if (erro) { await browser.close(); throw new Error(erro); }
  return { browser, page, erros, cargaMs: Date.now() - t0 };
}
// funções usadas dentro da página (estatística da imagem e memória)
const NA_PAGINA = () => {
  window.__img = () => {
    const c = document.getElementById('tela'); const gl = c.getContext('webgl2') || c.getContext('webgl');
    const w = gl.drawingBufferWidth; const h = gl.drawingBufferHeight; const px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let s = 0; let s2 = 0; let hash = 2166136261; const cores = new Set();
    for (let i = 0; i < px.length; i += 4) {
      const l = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]; s += l; s2 += l * l;
      cores.add(((px[i] >> 3) << 10) | ((px[i + 1] >> 3) << 5) | (px[i + 2] >> 3));
      hash = Math.imul(hash ^ px[i] ^ (px[i + 1] << 8) ^ (px[i + 2] << 16), 16777619);
    }
    const n = px.length / 4; const m = s / n;
    return { media: +m.toFixed(1), desvio: +Math.sqrt(Math.max(0, s2 / n - m * m)).toFixed(1), cores: cores.size, hash: (hash >>> 0).toString(16) };
  };
  window.__mem = async () => {
    for (let k = 0; k < 3; k++) { window.gc?.(); await new Promise((r) => setTimeout(r, 30)); }
    const info = window.__debug.palco.renderer.info.memory;
    return { heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null, geometrias: info.geometries, texturas: info.textures, cenasNaMemoria: window.__debug.cenas().length };
  };
};

// ---------- 1. capacidade do aparelho (sem navegador: navegador simulado) ----------
if (roda('capacidade')) try {
  console.log('Capacidade do aparelho → perfil escolhido (detecção simulada)');
  const { detectarCapacidade } = await import('../engine/desempenho.js');
  const casos = [
    { nome: 'PC com placa de vídeo (8 núcleos, 16 GB)', ua: 'Mozilla/5.0 (Windows NT 10.0) Chrome/124', gpu: 'ANGLE (NVIDIA GeForce RTX 3060)', nucleos: 8, mem: 16, tex: 16384, toque: false, espera: 'alto' },
    { nome: 'notebook simples (4 núcleos, 8 GB)', ua: 'Mozilla/5.0 (Windows NT 10.0) Chrome/124', gpu: 'ANGLE (Intel UHD Graphics 620)', nucleos: 4, mem: 8, tex: 16384, toque: false, espera: 'equilibrado' },
    { nome: 'nuvem sem placa (SwiftShader)', ua: 'Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/124', gpu: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))', nucleos: 4, mem: 8, tex: 8192, toque: false, espera: 'economico' },
    { nome: 'celular topo (8 núcleos, 8 GB)', ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile', gpu: 'Adreno (TM) 740', nucleos: 8, mem: 8, tex: 16384, toque: true, espera: 'equilibrado' },
    { nome: 'celular de entrada (4 núcleos, 3 GB)', ua: 'Mozilla/5.0 (Linux; Android 12; SM-A135) Mobile', gpu: 'Mali-G52', nucleos: 4, mem: 3, tex: 8192, toque: true, espera: 'economico' },
    { nome: 'iPhone (sem deviceMemory)', ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile', gpu: 'Apple GPU', nucleos: 6, mem: undefined, tex: 16384, toque: true, espera: 'economico' },
  ];
  const antes = { navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'), document: globalThis.document, matchMedia: globalThis.matchMedia, screen: globalThis.screen };
  const tab = [];
  for (const c of casos) {
    Object.defineProperty(globalThis, 'navigator', { value: { userAgent: c.ua, hardwareConcurrency: c.nucleos, deviceMemory: c.mem }, configurable: true });
    globalThis.matchMedia = () => ({ matches: c.toque });
    globalThis.screen = { width: c.toque ? 412 : 1920, height: c.toque ? 915 : 1080 };
    globalThis.document = { createElement: () => ({ getContext: () => ({ getExtension: (n) => (n === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 1 } : null), getParameter: (p) => (p === 1 ? c.gpu : c.tex), MAX_TEXTURE_SIZE: 2 }) }) };
    const r = detectarCapacidade();
    tab.push({ caso: c.nome, perfil: r.perfil, movel: r.movel, software: r.software });
    if (r.perfil === c.espera) ok(`${c.nome} → ${r.perfil}`); else falha(`${c.nome} → ${r.perfil} (esperado ${c.espera})`);
  }
  if (antes.navigator) Object.defineProperty(globalThis, 'navigator', antes.navigator); else delete globalThis.navigator;
  globalThis.document = antes.document; globalThis.matchMedia = antes.matchMedia; globalThis.screen = antes.screen;
  resultados.capacidade = tab;
} catch (e) { falha(`capacidade: ${String(e.message || e).slice(0, 300)}`); }

// ---------- 2. todos os cenários: nenhum vazio, sem erro, com tempo de montagem ----------
if (roda('cenarios')) try {
  console.log(`Cenários (${FUNDOS_NOMES.length}, V4, perfil equilibrado, 270×480)`);
  const proj = criarProjeto('_teste_cenarios', {
    versao: 4, creditos: false, diretor: false, contexto: false, desempenho: { perfil: 'equilibrado' },
    cenas: FUNDOS_NOMES.map((f) => ({ dur: 1, ambiente: { fundo: f }, personagens: [{ id: 'p', preset: 'mundinho', acoes: [{ clip: 'talk' }] }] })),
  });
  const { browser, page, erros } = await abrir(proj);
  await page.evaluate(NA_PAGINA);
  const tab = await page.evaluate(async () => {
    const out = [];
    const cenas = window.__info.cenas;
    for (let i = 0; i < cenas.length; i++) {
      const [a, b] = cenas[i];
      const t0 = performance.now(); window.renderAt(a + 0.02); const montagem = performance.now() - t0;
      const t1 = performance.now(); window.renderAt((a + b) / 2); const img = window.__img(); const quadro = performance.now() - t1;
      const r = window.__desempenho.resumo();
      out.push({ i, montagemMs: Math.round(montagem), quadroMs: Math.round(quadro), chamadas: r.chamadas, triangulos: r.triangulos, ...img });
      await new Promise((res) => setTimeout(res, 0));
    }
    return out;
  });
  await browser.close();
  let vazios = 0;
  tab.forEach((x, i) => {
    x.fundo = FUNDOS_NOMES[i]; x.v4 = FUNDOS_V4_NOMES.includes(x.fundo);
    const vazio = x.cores < 60 || x.desvio < 8 || x.chamadas < 12;
    if (vazio) { vazios++; falha(`cenário ${x.fundo} parece vazio (${x.cores} cores, desvio ${x.desvio}, ${x.chamadas} desenhos)`); }
  });
  if (!vazios) ok(`${tab.length} cenários com conteúdo (mín. ${Math.min(...tab.map((x) => x.cores))} cores, ${Math.min(...tab.map((x) => x.chamadas))} desenhos por quadro)`);
  if (erros.length) falha(`erros na página: ${erros.slice(0, 3).join(' | ')}`); else ok('nenhum erro no console');
  const lentos = [...tab].sort((a, b) => b.montagemMs - a.montagemMs).slice(0, 3);
  ok(`montagem média ${Math.round(tab.reduce((s, x) => s + x.montagemMs, 0) / tab.length)} ms (mais lentos: ${lentos.map((x) => `${x.fundo} ${x.montagemMs} ms`).join(', ')})`);
  resultados.cenarios = tab;
} catch (e) { falha(`cenarios: ${String(e.message || e).slice(0, 300)}`); }

// ---------- 3. memória: carregar e liberar cenas (vídeo longo, muitos cenários) ----------
if (roda('memoria')) try {
  console.log('Memória: 24 cenas, 12 cenários diferentes, indo e voltando');
  const fundos = ['cidade', 'fazenda', 'aeroporto', 'shopping', 'floresta_temperada', 'escola', 'porto', 'biblioteca', 'savana', 'centro', 'estacao_espacial', 'praia'];
  const proj = criarProjeto('_teste_memoria', {
    versao: 4, creditos: false, diretor: false, contexto: false, desempenho: { perfil: 'equilibrado' },
    cenas: [...fundos, ...fundos].map((f, i) => ({ dur: 2, ambiente: { fundo: f }, personagens: [{ id: 'p', preset: i % 2 ? 'cientista' : 'mundinho', acoes: [{ clip: i % 3 ? 'talk' : 'walk' }] }],
      objetos: [{ id: 'o', asset: ['caixa_madeira', 'planta_vaso', 'bicicleta', 'globo_terrestre'][i % 4], pos: [1.4, 0.4] }] })),
  });
  const medir = async (params) => {
    const { browser, page, erros, cargaMs } = await abrir(proj, { params });
    await page.evaluate(NA_PAGINA);
    const r = await page.evaluate(async () => {
      const cenas = window.__info.cenas; const serie = [];
      let primeira = null;
      for (let i = 0; i < cenas.length; i++) {
        const [a, b] = cenas[i];
        window.renderAt(a + 0.05); window.renderAt((a + b) / 2);
        if (i === 0) primeira = window.__img().hash;
        serie.push({ cena: i + 1, ...(await window.__mem()) });
      }
      // volta para a primeira cena (foi liberada): tem que sair igual
      window.renderAt(cenas[0][0] + 0.05); window.renderAt((cenas[0][0] + cenas[0][1]) / 2);
      const volta = window.__img().hash;
      return { serie, igualNaVolta: volta === primeira };
    });
    await browser.close();
    return { ...r, cargaMs, erros };
  };
  const sob = await medir({});
  const tudo = await medir({ sobdemanda: '0' });
  const pico = (s) => Math.max(...s.map((x) => x.heapMB));
  const fimS = sob.serie.at(-1); const metade = sob.serie[11];
  const crescimento = fimS.heapMB - metade.heapMB;
  if (Math.max(...sob.serie.map((x) => x.cenasNaMemoria)) <= 4) ok(`sob demanda: no máximo ${Math.max(...sob.serie.map((x) => x.cenasNaMemoria))} cenas montadas ao mesmo tempo (de 24)`);
  else falha(`sob demanda mantém ${Math.max(...sob.serie.map((x) => x.cenasNaMemoria))} cenas na memória`);
  if (crescimento < Math.max(15, metade.heapMB * 0.2)) ok(`memória estável: ${metade.heapMB} MB na cena 12 → ${fimS.heapMB} MB na cena 24 (geometrias ${metade.geometrias} → ${fimS.geometrias})`);
  else falha(`memória cresce: ${metade.heapMB} → ${fimS.heapMB} MB`);
  if (sob.igualNaVolta) ok('cena liberada e montada de novo sai idêntica (mesmo hash de imagem)'); else falha('a cena montada de novo saiu diferente');
  ok(`pico de memória JS: ${pico(sob.serie)} MB sob demanda × ${pico(tudo.serie)} MB tudo carregado · início ${sob.cargaMs} ms × ${tudo.cargaMs} ms`);
  if (sob.erros.length) falha(`erros: ${sob.erros.slice(0, 2).join(' | ')}`);
  resultados.memoria = { sobDemanda: sob, tudoCarregado: tudo };
} catch (e) { falha(`memoria: ${String(e.message || e).slice(0, 300)}`); }

// ---------- 4. ajuste automático de qualidade ----------
if (roda('adaptativo')) try {
  console.log('Ajuste automático (player, FPS simulado)');
  const { browser, page, erros } = await abrir('projects/exemplo-v4', { render: false, params: { perfil: 'alto' } });
  const r = await page.evaluate(() => {
    const d = window.__desempenho; const g = d.gerente; g.pararExibicao();
    let t = 1000; const subida = []; const descida = [];
    for (let i = 0; i < 120; i++) { t += 100; g.marcarExibicao(t); subida.push(g.nivel); } // 12 s a 10 FPS
    const pr = window.__debug.palco.renderer.getPixelRatio();
    for (let i = 0; i < 4000; i++) { t += 10; g.marcarExibicao(t); if (i % 100 === 0) descida.push(g.nivel); } // 40 s a 100 FPS
    g.adaptativo = false; d.definirNivel(3);
    for (let i = 0; i < 100; i++) { t += 100; g.marcarExibicao(t); }
    const manual = g.nivel;
    return { maxSubida: Math.max(...subida), passos: [...new Set(subida)], pixelRatioNoPior: pr, finalDescida: descida.at(-1), manual, painel: !!document.getElementById('botao-desempenho') };
  });
  await browser.close();
  if (r.maxSubida >= 5) ok(`FPS baixo → reduz em degraus: ${r.passos.join(' → ')} (resolução ${r.pixelRatioNoPior * 100}% no pior caso)`); else falha(`FPS baixo só chegou ao nível ${r.maxSubida}`);
  if (r.finalDescida === 0) ok('FPS alto de novo → volta ao perfil completo'); else falha(`não voltou ao nível 0 (ficou em ${r.finalDescida})`);
  if (r.manual === 3) ok('controle manual: nível fixado continua fixo com o automático desligado'); else falha('nível manual não ficou fixo');
  if (r.painel) ok('painel de desempenho presente no player (botão ⚙ / tecla D)'); else falha('sem painel de desempenho');
  if (erros.length) falha(`erros: ${erros.slice(0, 2).join(' | ')}`);
  resultados.adaptativo = r;
} catch (e) { falha(`adaptativo: ${String(e.message || e).slice(0, 300)}`); }

// ---------- 5. celular emulado: detecção, toque, perfil ----------
if (roda('celular')) try {
  console.log('Celular EMULADO (Android, toque, CPU 4× mais lenta; não é um aparelho real)');
  const { browser, page, erros, cargaMs } = await abrir('projects/exemplo-v4', { render: false, celular: true, W: 390, H: 700, params: { perfil: 'auto' } });
  const r = await page.evaluate(() => {
    const res = window.__desempenho.resumo();
    const tam = (id) => { const e = document.getElementById(id); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; };
    const c = document.getElementById('tela'); const gl = c.getContext('webgl2') || c.getContext('webgl'); const px = new Uint8Array(4);
    window.renderAt(2.9); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    // ler 1 pixel obriga o desenho a terminar (senão mede só o envio dos comandos)
    const t0 = performance.now(); for (let k = 0; k < 5; k++) { window.renderAt(3 + k * 0.5); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } const quadro = (performance.now() - t0) / 5;
    return { perfil: res.perfil, capacidade: res.capacidade, alvoFps: res.alvoFps, botaoTocar: tam('tocar'), botaoDesempenho: tam('botao-desempenho'), quadroMs: Math.round(quadro) };
  });
  await browser.close();
  if (r.capacidade?.movel && r.perfil === 'economico') ok(`perfil auto: detectado como celular de entrada → ${r.perfil} (alvo ${r.alvoFps} FPS)`); else falha(`celular emulado: movel=${r.capacidade?.movel}, perfil ${r.perfil}`);
  const alvoToque = (b) => b && Math.min(...b) >= 40;
  if (alvoToque(r.botaoTocar) && alvoToque(r.botaoDesempenho)) ok(`botões com área de toque ≥ 40 px (tocar ${r.botaoTocar.join('×')}, ⚙ ${r.botaoDesempenho.join('×')})`);
  else falha(`botões pequenos para o dedo: tocar ${r.botaoTocar}, ⚙ ${r.botaoDesempenho}`);
  ok(`abrir o player: ${cargaMs} ms · quadro ${r.quadroMs} ms (390×700, emulado)`);
  if (erros.length) falha(`erros: ${erros.slice(0, 2).join(' | ')}`);
  resultados.celular = { ...r, cargaMs };
} catch (e) { falha(`celular: ${String(e.message || e).slice(0, 300)}`); }

// ---------- 6. estresse: muita gente, objetos, partículas e vida (V3 × V4 × perfis) ----------
const desempenho = (proj, extra = [], raizKit = raiz) => {
  const arq = path.join(raiz, 'tests', '_tmp.json');
  const r = spawnSync(process.execPath, [path.join(raiz, 'tools', 'desempenho.mjs'), proj, '--quadros', rapido ? '8' : '16', '--json', arq, '--raiz', raizKit, ...extra], { cwd: raiz, encoding: 'utf8', timeout: 1800000 });
  if (r.status !== 0) return { erro: (r.stderr || r.stdout).trim().split('\n').slice(-2).join(' ') };
  const j = JSON.parse(fs.readFileSync(arq, 'utf8')); fs.rmSync(arq, { force: true });
  return j;
};
if (roda('estresse')) try {
  console.log('Estresse: 24 personagens + multidão de 60 + 50 objetos + chuva + vida máxima (só recursos da V3, para comparar)');
  const v3ids = JSON.parse(fs.readFileSync(path.join(raiz, 'catalog', 'v3_ids.json'), 'utf8'));
  const objs = (v3ids.scenery || []).filter((id) => !/predio|casa|ponte|navio|aviao|trem|montanha|vulcao|estadio|torre|celeiro|silo|galpao|fabrica|usina|foguete|igreja|escola_predio|hospital|shopping|onibus|caminhao|guindaste|barco|iate|catedral|castelo|piramide|farol|moinho|represa|estacao/.test(id)).slice(0, 50);
  const presets = (v3ids.characters || ['mundinho']).slice(0, 24);
  const clips = ['walk', 'talk', 'wave', 'dig', 'cheer', 'point', 'run', 'clap', 'think', 'jump', 'idle', 'dance'];
  const cena = (fundo) => ({
    dur: 3, ambiente: { fundo, clima: 'chuva' },
    personagens: presets.map((p, i) => ({ id: `p${i}`, preset: p, pos: [((i % 6) - 2.5) * 2.2, Math.floor(i / 6) * 2.2 - 3], acoes: [{ clip: clips[i % clips.length] }] })),
    multidoes: [{ n: 60, area: [-14, -16, 14, -9], acao: 'mix', semente: 3 }],
    objetos: objs.map((id, i) => ({ id: `o${i}`, asset: id, pos: [((i % 10) - 4.5) * 2.6, 6 + Math.floor(i / 10) * 2.6] })),
    camera: { tipo: 'fixa', pos: [0, 16, 30], olha: [0, 0, -2] },
  });
  const base = { creditos: false, vida: { populacao: 1.5 }, contexto: false, cenas: [cena('cidade'), cena('fazenda')] };
  const p3 = criarProjeto('_teste_estresse', { ...base, versao: 3 });
  const p4 = criarProjeto('_teste_estresse_v4', { ...base, versao: 4, diretor: false, detalhe: 1 });
  const casos = [
    ...(raizV3 ? [['V3 original (projeto V3)', p3, [], raizV3]] : []),
    ['V4 com projeto V3 (compatível)', p3, []],
    ['V4 perfil alto', p4, ['--perfil', 'alto']],
    ['V4 perfil alto + lotes', p4, ['--perfil', 'alto', '--params', 'lotes=1']],
    ['V4 perfil econômico', p4, ['--perfil', 'economico']],
    ['V4 econômico, celular emulado', p4, ['--perfil', 'economico', '--celular']],
  ];
  const tab = [];
  for (const [nome, p, extra, rk] of casos) {
    const j = desempenho(p, extra, rk || raiz);
    if (j.erro) { falha(`${nome}: ${j.erro}`); continue; }
    tab.push({ caso: nome, ...j });
    ok(`${nome}: quadro ${j.quadroMedioMs} ms (p95 ${j.quadroP95Ms}) · ${j.chamadasMedias} desenhos · ${Math.round(j.triangulosMedios / 1000)} mil triângulos · heap ${j.heapMB} MB · carga ${j.carregamentoMs} ms`);
    if (j.erros?.length) falha(`${nome}: erros na página: ${j.erros[0]}`);
  }
  if (raizV3) fs.rmSync(path.join(raizV3, p3), { recursive: true, force: true });
  resultados.estresse = tab;
} catch (e) { falha(`estresse: ${String(e.message || e).slice(0, 300)}`); }

// ---------- 7. projetos antigos: mesmo projeto na V3 e na V4 (antes × depois) ----------
if (roda('antigos')) try {
  console.log('Projetos antigos (V3 × V4, mesmo storyboard)');
  const tab = [];
  for (const p of ['projects/vitrine-v3', 'projects/dia-e-noite', 'projects/exemplo-casa']) {
    // projeto privado que não vem no pacote: avisa e segue, igual ao check.mjs
    if (!fs.existsSync(path.join(raiz, p, 'storyboard.json'))) { console.log(`  ! ${p}: pulado (projeto privado ausente)`); continue; }
    const depois = desempenho(p);
    const antes = raizV3 ? desempenho(p, [], raizV3) : null;
    if (depois.erro) { falha(`${p}: ${depois.erro}`); continue; }
    tab.push({ projeto: p, antes, depois });
    ok(`${p}: quadro ${antes && !antes.erro ? `${antes.quadroMedioMs} → ` : ''}${depois.quadroMedioMs} ms · heap ${antes && !antes.erro ? `${antes.heapMB} → ` : ''}${depois.heapMB} MB · carga ${antes && !antes.erro ? `${antes.carregamentoMs} → ` : ''}${depois.carregamentoMs} ms`);
  }
  if (raizV3) ok('imagem idêntica à V3: `node tools/comparar.mjs projects/<nome> --raizB <kit-v3>` (feito no desenvolvimento; ver docs/RELATORIO-V4.md)');
  resultados.antigos = tab;
} catch (e) { falha(`antigos: ${String(e.message || e).slice(0, 300)}`); }

// ---------- 8. V5: rótulos das partes ("por dentro") não se cobrem nem cobrem a legenda ----------
if (roda('rotulos')) try {
  const objs = ['coracao_por_dentro', 'turbina_aviao', 'motor_4_tempos', 'celula_por_dentro', 'rua_em_corte', 'chuveiro_eletrico'];
  console.log(`Rótulos V5 (${objs.length} objetos com muitas partes, 270×480 e 540×960)`);
  const proj = criarProjeto('_teste_rotulos', {
    versao: 5, creditos: false, vida: false, ambiente: { fundo: 'campo' },
    cenas: objs.map((a) => ({ dur: 6, receitas: [{ receita: 'por_dentro', asset: a }] })),
  });
  const tab = [];
  for (const [W, H] of [[270, 480], [540, 960]]) {
    const { browser, page, erros } = await abrir(proj, { W, H });
    const r = await page.evaluate(async (W, H) => {
      const cruza = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      const leg = (window.__storyboard.legendas?.posicaoY ?? 0.68) * document.getElementById('legenda').parentElement.getBoundingClientRect().height; // topo da legenda (mesmo sem narração)
      const out = [];
      for (const [a, b] of window.__info.cenas) for (let k = 1; k <= 6; k++) {
        const t = a + ((b - a) * k) / 7;
        window.renderAt(t);
        const rs = [...document.querySelectorAll('.elemento.etiqueta')].filter((e) => getComputedStyle(e).display !== 'none' && e.style.opacity !== '0')
          .map((e) => ({ txt: e.textContent, r: e.getBoundingClientRect() }));
        const ruins = [];
        rs.forEach((x, i) => {
          if (x.r.bottom > leg + 1) ruins.push(`${x.txt} cobre a legenda`);
          if (x.r.left < -1 || x.r.right > W + 1) ruins.push(`${x.txt} sai da tela`);
          for (const y of rs.slice(i + 1)) if (cruza(x.r, y.r)) ruins.push(`${x.txt} × ${y.txt}`);
        });
        out.push({ t: +t.toFixed(2), rotulos: rs.length, ruins });
      }
      return out;
    }, W, H);
    await browser.close();
    const ruins = r.filter((q) => q.ruins.length);
    const max = Math.max(...r.map((q) => q.rotulos));
    tab.push({ tela: `${W}x${H}`, quadros: r.length, maxRotulos: max, problemas: ruins.slice(0, 5) });
    if (!max) falha(`${W}×${H}: nenhum rótulo apareceu`);
    else if (ruins.length) falha(`${W}×${H}: ${ruins.length} quadro(s) com rótulo ruim, ex.: t=${ruins[0].t} ${ruins[0].ruins[0]}`);
    else ok(`${W}×${H}: ${r.length} quadros, até ${max} rótulos, nenhum cobre outro nem a legenda`);
    if (erros.length) falha(`${W}×${H}: erro na página: ${erros[0]}`);
  }
  resultados.rotulos = tab;
} catch (e) { falha(`rotulos: ${String(e.message || e).slice(0, 300)}`); }

// ---------- 9. V5: inspetor — 7 defeitos plantados → 7 achados; projeto limpo → 0 imagens; --corrigir conserta o mecânico ----------
if (roda('inspetor')) try {
  console.log('Inspetor V5 (render --conferir: 7 defeitos plantados, projeto limpo, --corrigir)');
  const casa = (extra = {}) => ({ id: 'casa', asset: 'casa_simples', pos: [0, 0], ...extra });
  const confete = (de, area, altura = 6) => [{ material: 'confete', de, ate: de + 3, area, altura }];
  const esperado = ['principal', 'costas', 'legenda', 'flutua', 'camera', 'parada', 'citado'];
  const proj = criarProjeto('_teste_inspetor', {
    versao: 5, diretor: false, vida: false, ambiente: { fundo: 'campo' },
    cenas: [
      { inicio: 0, fim: 3, objetos: [casa({ anim: { gira: 40 } }), { id: 'gira', asset: 'geladeira', pos: [14, 0], anim: { gira: 90 } }], camera: { tipo: 'enquadrar', alvo: 'casa', plano: 'geral', olhaDesloca: [14, 0, 0] } },
      { inicio: 3, fim: 6, personagens: [{ id: 'guia', preset: 'mundinho', pos: [0, 0], giro: 0, acoes: [{ clip: 'talk', de: 3, ate: 6, fala: true }] }], fluxos: confete(3, [-6, -6, 6, 6]), camera: { tipo: 'enquadrar', alvo: 'guia', plano: 'medio', angulo: 180 } },
      { inicio: 6, fim: 9, objetos: [casa({ anim: { gira: 40 } })], textos: [{ texto: 'BEM NA LEGENDA', de: 6, ate: 9, y: 0.72 }], camera: { tipo: 'enquadrar', alvo: 'casa', plano: 'geral' } },
      { inicio: 9, fim: 12, objetos: [{ id: 'geladeira', asset: 'geladeira', pos: [0, 2.5, 0], anim: { gira: 60 } }], camera: { tipo: 'enquadrar', alvo: 'geladeira', plano: 'geral' } },
      { inicio: 12, fim: 15, objetos: [casa()], fluxos: confete(12, [-1.5, -3, 1.5, -1], 3), camera: { tipo: 'fixa', pos: [0, 1.6, 0], olha: [0, 1.6, -6] } },
      { inicio: 15, fim: 18, objetos: [{ id: 'geladeira', asset: 'geladeira', pos: [0, 0] }], camera: { tipo: 'fixa', pos: [0, 1.5, 6], olha: [0, 1, 0] } },
      { inicio: 18, fim: 21, nota: 'Agora pegue o skate ali.', personagens: [{ id: 'ajudante', preset: 'pessoa', pos: [0, 0], acoes: [{ clip: 'wave', de: 18, ate: 21 }] }], fluxos: confete(18, [-5, -5, 5, 5]), camera: { tipo: 'enquadrar', alvo: 'ajudante', plano: 'medio' } },
    ],
  });
  const ws = 'Esta legenda aparece bem embaixo do texto grande'.split(' ').map((p, i) => ({ palavra: p, inicio: +(6.2 + i * 0.32).toFixed(2), fim: +(6.48 + i * 0.32).toFixed(2) }));
  fs.writeFileSync(path.join(raiz, proj, 'palavras.json'), JSON.stringify(ws));
  const conferir = (p, ...a) => {
    const r = spawnSync(process.execPath, ['tools/render.mjs', p, '--conferir', '--trabalhadores', '1', ...a], { cwd: raiz, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`render --conferir ${p}: ${(r.stderr || r.stdout).trim().split(/\r?\n/).slice(-2).join(' ')}`);
    return JSON.parse(fs.readFileSync(path.join(raiz, p, 'render', 'inspecao.json'), 'utf8'));
  };
  const i1 = conferir(proj);
  const achou = esperado.map((tp, i) => i1.problemas.some((q) => q.cena === i + 1 && q.tipo === tp));
  const extras = i1.problemas.filter((q) => esperado[q.cena - 1] !== q.tipo);
  const nAchou = achou.filter(Boolean).length;
  if (nAchou === 7 && !extras.length) ok(`7 defeitos plantados → 7 detectados, nenhum a mais (${i1.imagensParaAbrir} imagens)`);
  else falha(`detectados ${nAchou}/7 (faltou: ${esperado.filter((_, i) => !achou[i]).join(', ') || '-'}; a mais: ${extras.map((q) => `cena ${q.cena} ${q.tipo}`).join(', ') || '-'})`);
  // --corrigir: conserta 1–4 (câmera, giro, texto, chão); 5–7 ficam para quem escreve (câmera fixa, cena parada, objeto citado)
  conferir(proj, '--corrigir');
  const i2 = conferir(proj);
  const restam = [...new Set(i2.problemas.map((q) => q.cena))].sort();
  if (JSON.stringify(restam) === '[5,6,7]') ok('--corrigir consertou as cenas 1–4; sobram 5–7 (não são mecânicas)');
  else falha(`--corrigir: sobraram as cenas ${restam.join(', ') || 'nenhuma'} (esperado 5, 6, 7): ${i2.problemas.filter((q) => q.cena < 5).map((q) => `cena ${q.cena} ${q.msg}`).join(' | ')}`);
  // projeto limpo: cópia do exemplo V4
  const limpo = path.join('projects', '_teste_inspetor_limpo');
  fs.cpSync(path.join(raiz, 'projects', 'exemplo-v4'), path.join(raiz, limpo), { recursive: true, filter: (f) => !/^render([\\/]|$)/.test(path.relative(path.join(raiz, 'projects', 'exemplo-v4'), f)) });
  projetosTemp.push(path.join(raiz, limpo));
  const i3 = conferir(limpo);
  if (!i3.imagensParaAbrir) ok(`projeto limpo (exemplo-v4, ${i3.cenas} cenas) → 0 imagens para abrir`);
  else falha(`projeto limpo: ${i3.imagensParaAbrir} imagem(ns): ${i3.problemas.slice(0, 2).map((q) => `cena ${q.cena} ${q.msg}`).join(' | ')}`);
  resultados.inspetor = { plantados: 7, detectados: nAchou, extras: extras.length, depoisDeCorrigir: restam, limpo: { cenas: i3.cenas, imagens: i3.imagensParaAbrir } };
} catch (e) { falha(`inspetor: ${String(e.message || e).slice(0, 300)}`); }

server.close();
for (const p of projetosTemp) fs.rmSync(p, { recursive: true, force: true });
resultados.quando = new Date().toISOString();
resultados.ambiente = { navegador: 'Chromium sem janela', gpu: 'SwiftShader (CPU) se não houver placa', nucleos: (await import('node:os')).cpus().length, celular: 'emulado' };
fs.mkdirSync(path.dirname(saida), { recursive: true });
fs.writeFileSync(saida, JSON.stringify(resultados, null, 1));
console.log(falhas ? `\n${falhas} falha(s). Resultados: tests/resultados-v4.json` : '\nTudo certo. Resultados: tests/resultados-v4.json');
process.exit(falhas ? 1 : 0);
