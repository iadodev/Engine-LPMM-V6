// Gera as imagens PNG de rachadura da V7 (assets/texturas/rachaduras/), sempre iguais (semente fixa).
// Cada família tem 4 estágios: o estágio N contém as linhas do N-1 e mais um pedaço (a rachadura "cresce" trocando
// de imagem, sem mexer no tamanho). Linhas brancas em fundo transparente: a cor vem do material ("cor" no objeto).
//   rachadura_1..4        uma rachadura que corre a partir do centro (parede, chão, muro, madeira)
//   rachadura_teia_1..4   impacto com raios e anéis (vidro, tela, gelo)
// Você pode trocar por PNGs seus (mesmo nome) ou usar outro arquivo com "imagem": "minha.png" no projeto.
// Uso: node tools/gerar-rachaduras.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pasta = path.join(raiz, 'assets/texturas/rachaduras');
const N = 512;

function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function png(rgba) {
  const bloco = (tipo, dados) => { const t = Buffer.from(tipo, 'ascii'); const n = Buffer.alloc(4); n.writeUInt32BE(dados.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(Buffer.concat([t, dados]))); return Buffer.concat([n, t, dados, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(N, 0); ihdr.writeUInt32BE(N, 4); ihdr[8] = 8; ihdr[9] = 6;
  const cru = Buffer.alloc(N * (N * 4 + 1));
  for (let y = 0; y < N; y++) Buffer.from(rgba.buffer, y * N * 4, N * 4).copy(cru, y * (N * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', ihdr), bloco('IDAT', zlib.deflateSync(cru, { level: 9 })), bloco('IEND', Buffer.alloc(0))]);
}
// risca um segmento com espessura (px) e borda suave no canal alfa
function risco(alfa, [x0, y0], [x1, y1], e0, e1) {
  const m = Math.max(e0, e1) + 1.5;
  const xa = Math.max(0, Math.floor(Math.min(x0, x1) - m)); const xb = Math.min(N - 1, Math.ceil(Math.max(x0, x1) + m));
  const ya = Math.max(0, Math.floor(Math.min(y0, y1) - m)); const yb = Math.min(N - 1, Math.ceil(Math.max(y0, y1) + m));
  const dx = x1 - x0; const dy = y1 - y0; const L2 = dx * dx + dy * dy || 1;
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
    const u = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / L2));
    const d = Math.hypot(x - x0 - dx * u, y - y0 - dy * u); const e = (e0 + (e1 - e0) * u) / 2;
    const a = Math.max(0, Math.min(1, e + 0.7 - d));
    const i = y * N + x; alfa[i] = Math.max(alfa[i], a);
  }
}
function gravar(nome, alfa) {
  const rgba = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = 255; rgba[i * 4 + 3] = Math.round(alfa[i] * 255); }
  fs.writeFileSync(path.join(pasta, `${nome}.png`), png(rgba));
}
// galho que anda em zigue-zague; devolve segmentos { a, b, e0, e1, ordem } (ordem 0..1 = quando aparece)
function galho(r, segs, x, y, ang, comp, esp, ordem0, ordem1, nivel) {
  const passos = 7 + Math.floor(r() * 4);
  for (let s = 0; s < passos; s++) {
    const len = (comp / passos) * (0.7 + r() * 0.6);
    const nx = x + Math.cos(ang) * len; const ny = y + Math.sin(ang) * len;
    const e0 = esp * (1 - s / passos * 0.75); const e1 = esp * (1 - (s + 1) / passos * 0.75);
    const ordem = ordem0 + (ordem1 - ordem0) * (s / passos);
    segs.push({ a: [x, y], b: [nx, ny], e0, e1, ordem });
    if (nivel < 2 && r() < 0.32) galho(r, segs, nx, ny, ang + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), comp * 0.4, e1 * 0.75, ordem, Math.min(1, ordem + 0.35), nivel + 1);
    x = nx; y = ny; ang += (r() - 0.5) * 0.9;
    if (x < 6 || y < 6 || x > N - 6 || y > N - 6) break;
  }
}
function familia(nome, segs) {
  for (let k = 1; k <= 4; k++) {
    const alfa = new Float32Array(N * N); const lim = k / 4;
    for (const s of segs) if (s.ordem < lim - 1e-9) risco(alfa, s.a, s.b, s.e0, s.e1);
    gravar(`${nome}_${k}`, alfa);
  }
}
fs.mkdirSync(pasta, { recursive: true });
{ // rachadura comum: dois galhos principais opostos a partir do centro
  const r = rng(71); const segs = []; const a = r() * Math.PI;
  galho(r, segs, N / 2, N / 2, a, N * 0.5, 11, 0, 0.95, 0);
  galho(r, segs, N / 2, N / 2, a + Math.PI + (r() - 0.5) * 0.5, N * 0.45, 10, 0.05, 1, 0);
  familia('rachadura', segs);
}
{ // teia de impacto: raios e anéis ligando os raios
  const r = rng(37); const segs = []; const nR = 11; const pontas = [];
  for (let k = 0; k < nR; k++) {
    let ang = ((k + r() * 0.6) / nR) * Math.PI * 2; let x = N / 2; let y = N / 2; const pts = [];
    for (let s = 0; s < 5; s++) {
      const len = N * (0.05 + r() * 0.06) * (1 + s * 0.25); const nx = x + Math.cos(ang) * len; const ny = y + Math.sin(ang) * len;
      segs.push({ a: [x, y], b: [nx, ny], e0: 6 - s * 0.8, e1: 5.2 - s * 0.8, ordem: s / 5 * 0.8 }); pts.push([nx, ny]);
      x = nx; y = ny; ang += (r() - 0.5) * 0.5;
      if (x < 8 || y < 8 || x > N - 8 || y > N - 8) break;
    }
    pontas.push(pts);
  }
  for (const nivel of [0, 1, 2]) for (let k = 0; k < nR; k++) {
    const A = pontas[k][nivel]; const B = pontas[(k + 1) % nR][nivel];
    if (A && B && Math.hypot(B[0] - A[0], B[1] - A[1]) < N * 0.3) segs.push({ a: A, b: [(A[0] + B[0]) / 2 + (r() - 0.5) * 10, (A[1] + B[1]) / 2 + (r() - 0.5) * 10], e0: 3.4, e1: 2.8, ordem: 0.3 + nivel * 0.22 }, { a: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], b: B, e0: 2.8, e1: 3.4, ordem: 0.32 + nivel * 0.22 });
  }
  for (let k = 0; k < 9; k++) { const a = r() * Math.PI * 2; const d = 8 + r() * 10; segs.push({ a: [N / 2, N / 2], b: [N / 2 + Math.cos(a) * d, N / 2 + Math.sin(a) * d], e0: 3, e1: 2, ordem: 0 }); }
  familia('rachadura_teia', segs);
}
console.log('rachaduras geradas em', path.relative(raiz, pasta), fs.readdirSync(pasta).join(' '));
