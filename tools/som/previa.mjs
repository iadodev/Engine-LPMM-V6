// Prévia de todos os sons: um MP3 por efeito (3 variações em sequência) e um trecho de cada música,
// mais a página catalog/sons/index.html para ouvir no navegador (npm run estudio → Sons).
//   node tools/som/previa.mjs            → tudo
//   node tools/som/previa.mjs erro acerto → só esses
// Também mede o volume de pico e a energia de ruído de cada efeito (para conferir que nada é áspero ou alto demais).

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SR, novo, somar, gravarWav, pico } from './sintetizador.mjs';
import { EFEITOS, EFEITOS_NOMES, LOOPS, GRUPOS_SONS } from './efeitos.mjs';
import { gerarMusica, ESTILOS_NOMES } from './musica.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const destino = path.join(raiz, 'catalog', 'sons');
fs.mkdirSync(destino, { recursive: true });
const pedidos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const tmp = path.join(destino, '_tmp.wav');
const mp3 = (wavL, wavR, nome) => {
  gravarWav(tmp, wavL, wavR);
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-codec:a', 'libmp3lame', '-b:a', '128k', path.join(destino, `${nome}.mp3`)]);
  if (r.status !== 0) fs.copyFileSync(tmp, path.join(destino, `${nome}.wav`));
};
// "aspereza": fração da energia acima de 6 kHz (ruído/chiado) — efeitos limpos ficam baixos
function aspereza(x) { let a = 0; let tot = 0; let prev = 0; for (let i = 0; i < x.length; i++) { const d = x[i] - prev; prev = x[i]; a += d * d; tot += x[i] * x[i]; } return tot ? a / tot : 0; }

const relatorio = [];
for (const nome of EFEITOS_NOMES.filter((n) => !pedidos.length || pedidos.includes(n))) {
  if (EFEITOS[nome] === EFEITOS.falha && nome === 'falha') continue; // apelidos repetidos
  const vars = LOOPS.has(nome) ? [0] : [0, 1, 2];
  const bufs = vars.map((v) => EFEITOS[nome](v));
  const total = bufs.reduce((s, b) => s + b.length / SR + 0.35, 0.2);
  const L = novo(total);
  let t = 0.1;
  for (const b of bufs) { somar(L, b, t, 1); t += b.length / SR + 0.35; }
  mp3(L, L, nome);
  relatorio.push({ nome, pico: +pico(L).toFixed(2), aspereza: +aspereza(bufs[0]).toFixed(3), duracao: +(bufs[0].length / SR).toFixed(2), variacoes: vars.length });
}
const musicas = [];
for (const estilo of ESTILOS_NOMES.filter((n) => !pedidos.length || pedidos.includes(n))) {
  const m = gerarMusica(16, { estilo, semente: 7 });
  mp3(m.L, m.R, `musica_${estilo}`);
  musicas.push(estilo);
}
fs.rmSync(tmp, { force: true });

const apelidos = { falha: 'erro', sucesso: 'acerto', transicao: 'whoosh', nao: 'buzz', uau: 'descoberta', info: 'destaque', vitoria: 'conclusao' };
const grupos = Object.entries(GRUPOS_SONS).map(([g, lista]) => `<h2>${g}</h2>${lista.map((n) => `<div class="s"><b>${n}</b>${Object.entries(apelidos).filter(([, v]) => v === n).map(([a]) => ` <small>(= ${a})</small>`).join('')}<audio controls preload="none" src="${n}.mp3"></audio></div>`).join('')}`).join('');
fs.writeFileSync(path.join(destino, 'index.html'), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sons da engine</title>
<style>body{margin:0;padding:16px;font:15px system-ui,sans-serif;background:#14161a;color:#eee}h1{font-size:20px}h2{color:#ffd60a;text-transform:capitalize;margin:22px 0 8px}.s{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid #2a2d33}.s b{min-width:120px}audio{height:34px;max-width:100%}small{color:#9aa}</style>
<h1>Sons da engine MundoModelado</h1><p>Cada efeito toca as 3 variações em sequência (a engine alterna sozinha para não repetir). Todos gerados pela engine, sem direitos autorais.</p>
${grupos}<h2>Músicas</h2>${musicas.map((m) => `<div class="s"><b>${m}</b><audio controls preload="none" src="musica_${m}.mp3"></audio></div>`).join('')}`);
fs.writeFileSync(path.join(destino, 'relatorio.json'), JSON.stringify({ efeitos: relatorio, musicas }, null, 1));
console.log(`Prévias: catalog/sons/ (${relatorio.length} efeitos, ${musicas.length} músicas) → catalog/sons/index.html`);
