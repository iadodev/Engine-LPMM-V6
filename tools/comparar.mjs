// Compara a IMAGEM de duas execuções do motor quadro a quadro (teste de compatibilidade e de otimizações sem perda).
//   node tools/comparar.mjs projects/<nome>                         → V4 padrão × V4 "clássico" (sem lotes e sem carga sob demanda)
//   node tools/comparar.mjs projects/<nome> --raizB ../kit-v3       → este kit × outro kit (ex.: a V3 original)
//   node tools/comparar.mjs projects/<a> --projetoB projects/<b>      → dois projetos (ex.: o mesmo vídeo escrito em V4 e em V5)
//   opções: --quadros N (padrão 1 por cena) | --a "lotes=0&sobdemanda=0" | --b "" | --w 540 --h 960 | --json arq
// Abre um lado de cada vez (renderiza A, fecha, renderiza B): metade da memória num PC de 8 GB.
// Resultado por quadro: diferença média (0–255) e % de pixels com diferença > 8. Tudo < 1% = visualmente igual.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { acharNavegador } from './navegador.mjs';

const aqui = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const valor = (n, p) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : p; };
const comValor = ['projetoB', 'raizA', 'raizB', 'a', 'b', 'w', 'h', 'json', 'quadros', 'imagem', 't'];
const projeto = args.find((a, i) => !a.startsWith('--') && !comValor.includes(args[i - 1]?.replace(/^--/, '')));
if (!projeto) { console.error('Uso: node tools/comparar.mjs projects/<nome> [--raizB pasta] [--a params] [--b params]'); process.exit(1); }
const raizA = path.resolve(valor('raizA', aqui));
const raizB = path.resolve(valor('raizB', aqui));
const mesmoKit = raizA === raizB;
const pa = valor('a', mesmoKit ? '' : '');
const pb = valor('b', mesmoKit && !args.includes('--projetoB') ? 'lotes=0&sobdemanda=0' : '');
const W = Number(valor('w', 540)); const H = Number(valor('h', 960));
for (const r of [raizA, raizB]) {
  const d = path.join(r, projeto);
  if (!fs.existsSync(path.join(d, 'storyboard.json'))) { fs.mkdirSync(d, { recursive: true }); for (const f of fs.readdirSync(path.join(aqui, projeto))) if (/\.(json)$/.test(f)) fs.copyFileSync(path.join(aqui, projeto, f), path.join(d, f)); }
}
const browser = await puppeteer.launch({ executablePath: acharNavegador(), headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--hide-scrollbars'], defaultViewport: { width: W, height: H } });
async function abrir(raiz, extra, proj = projeto) {
  const { startServer } = await import(`${pathToFileURL(path.join(raiz, 'tools', 'serve.mjs')).href}?r=${encodeURIComponent(raiz)}`);
  const { server, port } = await startServer(0);
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${port}/engine/player.html?projeto=${proj}&render=1&w=${W}&h=${H}${extra ? `&${extra}` : ''}`);
  await page.waitForFunction('window.__pronto === true || window.__erro', { timeout: 300000 });
  const e = await page.evaluate('window.__erro'); if (e) throw new Error(e);
  return { page, server };
}
let A; let B;
try {
  const projB = valor('projetoB', projeto);
  A = await abrir(raizA, pa);
  const info = await A.page.evaluate('window.__info');
  const n = Number(valor('quadros', 0));
  const so = valor('t'); const tempos = so ? [Number(so)] : n ? Array.from({ length: n }, (_, i) => ((i + 0.5) / n) * info.duracao) : info.cenas.map(([a, b]) => (a + b) / 2);
  const ler = (page, t) => page.evaluate((x) => { window.renderAt(x); const c = document.getElementById('tela'); const p = document.createElement('canvas'); p.width = c.width; p.height = c.height; const g = p.getContext('2d'); g.drawImage(c, 0, 0); return Array.from(g.getImageData(0, 0, p.width, p.height).data); }, t);
  const fa = [];
  for (const t of tempos) fa.push(Uint8Array.from(await ler(A.page, t)));
  await A.page.close(); A.server.close(); A = null;
  B = await abrir(raizB, pb, projB);
  const res = [];
  for (const [k, t] of tempos.entries()) {
    const da = fa[k]; const db = await ler(B.page, t);
    let soma = 0; let dif = 0; let px = 0;
    for (let i = 0; i < da.length; i += 4) { const d = (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2])) / 3; soma += d; if (d > 8) dif++; px++; }
    res.push({ t: +t.toFixed(2), media: +(soma / px).toFixed(3), pct: +((dif / px) * 100).toFixed(3), identico: soma === 0 });
    if (valor('imagem') && (!res.melhor || res[res.length - 1].pct > res.melhor)) {
      res.melhor = res[res.length - 1].pct;
      // A | B | diferença (vermelho) lado a lado, em PPM → PNG pelo ffmpeg
      const out = Buffer.alloc(W * 3 * H * 3);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4; const d = Math.min(255, ((Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2])) / 3) * 8);
        for (const [k, cor] of [[0, [da[i], da[i + 1], da[i + 2]]], [1, [db[i], db[i + 1], db[i + 2]]], [2, [d, 0, 0]]]) out.set(cor, (y * W * 3 + k * W + x) * 3);
      }
      const ppm = Buffer.concat([Buffer.from(`P6 ${W * 3} ${H} 255\n`), out]);
      const { spawnSync } = await import('node:child_process');
      spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'ppm_pipe', '-i', '-', valor('imagem')], { input: ppm });
    }
  }
  const pior = res.reduce((m, r) => (r.pct > m.pct ? r : m), res[0]);
  const ok = res.every((r) => r.pct < 1);
  console.log(`${projeto}${projB !== projeto ? ` × ${projB}` : ''}: ${res.length} quadros · pior quadro t=${pior.t}s → ${pior.pct}% dos pixels diferentes (média ${pior.media}) · ${ok ? 'VISUALMENTE IGUAL' : 'DIFERENTE'} · ${res.filter((r) => r.identico).length}/${res.length} idênticos pixel a pixel`);
  if (valor('json')) fs.writeFileSync(valor('json'), JSON.stringify({ projeto, projetoB: projB, a: path.relative(aqui, raizA) || '.', b: path.relative(aqui, raizB) || '.', pa, pb, quadros: res, ok }, null, 2));
  await browser.close(); B.server.close();
  process.exit(ok ? 0 : 3);
} catch (e) { console.error(`Falhou: ${e.message}`); await browser.close(); process.exit(1); }
