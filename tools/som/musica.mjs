// Música de fundo procedural (sem direitos autorais), sempre igual para a mesma semente.
// Estilos: alegre | curiosidade | epico | calmo | tenso. A intensidade sobe nos capítulos e termina com um acorde final.

import { SR, novo, tom, ruido, nota, rng, passaBaixa } from './sintetizador.mjs';

export const ESTILOS = {
  alegre: { bpm: 112, menor: false, prog: [0, 7, 9, 5], bateria: 'pop', lead: 'arpejo', base: 60 },
  curiosidade: { bpm: 100, menor: true, prog: [0, 8, 3, 10], bateria: 'leve', lead: 'pizz', base: 57 },
  epico: { bpm: 88, menor: true, prog: [0, 8, 3, 10], bateria: 'tons', lead: 'arpejo', base: 50 },
  calmo: { bpm: 76, menor: false, prog: [0, 5, 9, 7], bateria: 'nenhuma', lead: 'teclas', base: 62 },
  tenso: { bpm: 124, menor: true, prog: [0, 0, 1, 0], bateria: 'pulso', lead: 'ostinato', base: 52 },
  // V3
  infantil: { bpm: 120, menor: false, prog: [0, 5, 7, 0], bateria: 'leve', lead: 'marimba', base: 64 },
  lofi: { bpm: 78, menor: false, prog: [0, 9, 5, 7], bateria: 'lofi', lead: 'teclas', base: 60, padFiltro: 900 },
  aventura: { bpm: 104, menor: false, prog: [0, 7, 5, 9], bateria: 'tons', lead: 'arpejo', base: 57 },
  tecnologia: { bpm: 118, menor: true, prog: [0, 3, 8, 10], bateria: 'pulso', lead: 'sintetizador', base: 55, suave: true },
  acustico: { bpm: 96, menor: false, prog: [0, 5, 9, 7], bateria: 'leve', lead: 'violao', base: 59 },
  misterio: { bpm: 84, menor: true, prog: [0, 1, 0, 8], bateria: 'leve', lead: 'marimba', base: 55 },
};
export const ESTILOS_NOMES = Object.keys(ESTILOS);

function acorde(raiz, menorTom) {
  // qualidade do acorde pelo grau (tríades diatônicas)
  const r = ((raiz % 12) + 12) % 12;
  const menorGrau = menorTom ? [0, 5, 7].includes(r) : [2, 4, 9].includes(r);
  return [0, menorGrau ? 3 : 4, 7].map((i) => raiz + i);
}

function kick(L, R, t, v = 0.9) { const b = new Float32Array(Math.ceil(0.25 * SR)); tom(b, 0, 0.12, { freq: 130, freqFim: 42, vol: v, a: 0.001, d: 0.12, s: 0.2, r: 0.08 }); add(L, R, b, t, 1, 1); }
function snare(L, R, t, v = 0.5, sem = 1) { const b = new Float32Array(Math.ceil(0.25 * SR)); ruido(b, 0, 0.09, { vol: v, cutIni: 6000, passaAlta: 900, a: 0.001, d: 0.08, s: 0.2, r: 0.07, semente: sem }); tom(b, 0, 0.05, { freq: 190, freqFim: 150, vol: v * 0.5, a: 0.001, d: 0.05, s: 0, r: 0.03 }); add(L, R, b, t, 0.95, 1); }
function hat(L, R, t, v = 0.18, sem = 1, pan = 0.3) { const b = new Float32Array(Math.ceil(0.08 * SR)); ruido(b, 0, 0.015, { vol: v, cutIni: 12000, passaAlta: 6000, a: 0.0005, d: 0.015, s: 0, r: 0.02, semente: sem }); add(L, R, b, t, 1 - pan, 1 + pan); }
function prato(L, R, t, v = 0.3, sem = 1) { const b = new Float32Array(Math.ceil(1.8 * SR)); ruido(b, 0, 0.05, { vol: v, cutIni: 12000, passaAlta: 4000, a: 0.001, d: 1.4, s: 0, r: 0.3, semente: sem }); add(L, R, b, t, 1, 1); }
function tambor(L, R, t, f, v = 0.6) { const b = new Float32Array(Math.ceil(0.5 * SR)); tom(b, 0, 0.2, { freq: f, freqFim: f * 0.6, vol: v, a: 0.002, d: 0.25, s: 0.1, r: 0.15 }); ruido(b, 0, 0.03, { vol: v * 0.3, cutIni: 2000, semente: 3 }); add(L, R, b, t, 1, 1); }
function add(L, R, b, t, gl, gr) { const i0 = Math.round(t * SR); for (let i = 0; i < b.length; i++) { const j = i0 + i; if (j >= 0 && j < L.length) { L[j] += b[i] * gl; R[j] += b[i] * gr; } } }

// duracao (s), opcoes: { estilo, semente, capitulos: [tempos], bpm }
export function gerarMusica(duracao, o = {}) {
  const E = ESTILOS[o.estilo] || ESTILOS.alegre;
  const r = rng(o.semente ?? 7);
  const bpm = o.bpm || E.bpm;
  const beat = 60 / bpm;
  const bar = beat * 4;
  const total = duracao + 1.5;
  const L = novo(total);
  const Rr = novo(total);
  const pad = novo(total);
  const capitulos = (o.capitulos || []).filter((x) => x > bar * 1.5 && x < duracao - bar);
  const transp = Math.floor(r() * 3) - 1; // pequena variação de tom por semente
  const base = E.base + transp;
  const nBars = Math.ceil(total / bar);
  const fimMusica = duracao;

  for (let b = 0; b < nBars; b++) {
    const t0 = b * bar;
    if (t0 >= fimMusica) break;
    const final = t0 + bar >= fimMusica - 0.01;
    const raiz = base + E.prog[b % E.prog.length];
    const ac = acorde(raiz, E.menor);
    const intro = b < 2;
    const durAc = Math.min(bar, fimMusica - t0);
    // pad (acorde sustentado)
    for (const n of ac) tom(pad, t0, durAc * 0.98, { freq: nota(n), onda: 'serra', vol: 0.05, a: 0.25, d: 0.3, s: 0.8, r: final ? 1.2 : 0.4, vibrato: 0.003, vibFreq: 4 + r() });
    // baixo
    const raizB = raiz - 24;
    if (E.bateria === 'pulso') for (let k = 0; k < 8; k++) tom(L, t0 + k * beat / 2, beat * 0.4, { freq: nota(raizB), onda: 'triangulo', vol: 0.32, a: 0.004, d: 0.1, s: 0.5, r: 0.05 });
    else for (const [k, d] of [[0, 1.5], [2, 1], [3.5, 0.5]]) if (t0 + k * beat < fimMusica) tom(L, t0 + k * beat, beat * d * 0.9, { freq: nota(raizB + (k === 3.5 ? 7 : 0)), onda: 'triangulo', vol: 0.34, a: 0.005, d: 0.15, s: 0.6, r: 0.08 });
    if (final) { tom(L, t0, 2.2, { freq: nota(raizB), onda: 'triangulo', vol: 0.34, a: 0.005, d: 0.3, s: 0.6, r: 1 }); }
    // melodia/acompanhamento
    if (!intro && !final) {
      const notas = [...ac.map((n) => n + 12), ac[0] + 24];
      if (E.lead === 'arpejo') for (let k = 0; k < 8; k++) { const n = notas[(k + (b % 2)) % notas.length]; tom(L, t0 + (k * beat) / 2, beat * 0.3, { freq: nota(n), onda: 'triangulo', vol: 0.11, a: 0.003, d: 0.15, s: 0.2, r: 0.12 }); tom(Rr, t0 + (k * beat) / 2 + 0.012, beat * 0.3, { freq: nota(n), onda: 'triangulo', vol: 0.11, a: 0.003, d: 0.15, s: 0.2, r: 0.12 }); }
      if (E.lead === 'pizz') for (let k = 0; k < 8; k++) if (r() < 0.75) { const n = notas[Math.floor(r() * notas.length)]; const buf = k % 2 ? Rr : L; tom(buf, t0 + (k * beat) / 2, 0.06, { freq: nota(n), onda: 'quadrada', vol: 0.07, a: 0.002, d: 0.12, s: 0, r: 0.05 }); }
      if (E.lead === 'teclas') for (let k = 0; k < 4; k++) { const n = notas[(k * 2 + b) % notas.length]; tom(k % 2 ? Rr : L, t0 + k * beat, beat * 0.8, { freq: nota(n), onda: 'seno', vol: 0.13, a: 0.01, d: 0.4, s: 0.3, r: 0.3, harm: [0.25, 0.1] }); }
      if (E.lead === 'marimba') for (let k = 0; k < 8; k++) if (k % 3 !== 2 || r() < 0.5) { const n = notas[(k * 3 + b) % notas.length] + (k === 6 ? 12 : 0); const buf = k % 2 ? Rr : L; tom(buf, t0 + (k * beat) / 2, 0.04, { freq: nota(n), vol: 0.16, a: 0.002, d: 0.3, s: 0, r: 0.2, harm: [0, 0.15] }); }
      if (E.lead === 'violao') for (let k = 0; k < 8; k++) { const n = [ac[0], ac[1] + 12, ac[2], ac[1] + 12, ac[0] + 12, ac[2], ac[1] + 12, ac[2] + 12][k]; tom(k % 2 ? Rr : L, t0 + (k * beat) / 2, 0.03, { freq: nota(n), onda: 'triangulo', vol: 0.14, a: 0.002, d: 0.45, s: 0, r: 0.25, harm: [0.3, 0.12] }); }
      if (E.lead === 'sintetizador') for (let k = 0; k < 16; k++) { const n = notas[(k + (b % 4)) % notas.length] + (k % 8 === 7 ? 12 : 0); tom(k % 2 ? Rr : L, t0 + (k * beat) / 4, beat * 0.16, { freq: nota(n), onda: 'triangulo', vol: 0.07, a: 0.003, d: 0.08, s: 0.2, r: 0.05 }); }
      if (E.lead === 'ostinato') for (let k = 0; k < 16; k++) { const n = ac[0] + 12 + [0, 3, 7, 3][k % 4]; tom(k % 2 ? Rr : L, t0 + (k * beat) / 4, beat * 0.18, { freq: nota(n), onda: 'serra', vol: 0.05, a: 0.002, d: 0.06, s: 0.3, r: 0.03 }); }
    }
    // bateria
    if (intro && E.bateria !== 'tons') continue;
    const virada = capitulos.some((c) => c >= t0 + bar - 0.01 && c < t0 + bar * 1.99) || capitulos.some((c) => Math.abs(c - (t0 + bar)) < bar * 0.5);
    if (E.bateria === 'pop') {
      for (const k of [0, 2, 2.5]) kick(L, Rr, t0 + k * beat, 0.85);
      for (const k of [1, 3]) snare(L, Rr, t0 + k * beat, 0.42, b * 4 + k);
      for (let k = 0; k < 8; k++) hat(L, Rr, t0 + (k * beat) / 2, k % 2 ? 0.1 : 0.16, b * 8 + k);
    } else if (E.bateria === 'leve') {
      kick(L, Rr, t0, 0.7);
      snare(L, Rr, t0 + 2 * beat, 0.25, b);
      for (let k = 0; k < 4; k++) hat(L, Rr, t0 + k * beat + beat / 2, 0.12, b * 4 + k, 0.5);
    } else if (E.bateria === 'tons') {
      tambor(L, Rr, t0, 90, 0.7); tambor(L, Rr, t0 + 1.5 * beat, 110, 0.5); tambor(L, Rr, t0 + 2 * beat, 90, 0.7);
      if (!intro) for (let k = 0; k < 4; k++) hat(L, Rr, t0 + k * beat, 0.08, b * 4 + k);
    } else if (E.bateria === 'pulso') {
      for (let k = 0; k < 4; k++) kick(L, Rr, t0 + k * beat, E.suave ? 0.45 : 0.6);
      for (let k = 0; k < 16; k++) hat(L, Rr, t0 + (k * beat) / 4, (k % 4 === 2 ? 0.14 : 0.07) * (E.suave ? 0.7 : 1), b * 16 + k);
    } else if (E.bateria === 'lofi') {
      const sw = beat * 0.08;
      kick(L, Rr, t0, 0.55); kick(L, Rr, t0 + 2.5 * beat + sw, 0.4);
      for (const k of [1, 3]) snare(L, Rr, t0 + k * beat + sw, 0.22, b * 4 + k);
      for (let k = 0; k < 8; k++) hat(L, Rr, t0 + (k * beat) / 2 + (k % 2 ? sw : 0), 0.07, b * 8 + k, 0.2);
    }
    if (virada && E.bateria !== 'nenhuma') for (let k = 0; k < 4; k++) snare(L, Rr, t0 + 3 * beat + (k * beat) / 4, 0.2 + k * 0.08, 900 + b * 4 + k);
  }
  for (const c of capitulos) prato(L, Rr, c, 0.22, Math.round(c * 10));
  if (E.bateria !== 'nenhuma') prato(L, Rr, Math.max(0, Math.floor(fimMusica / bar) * bar), 0.25, 77);

  passaBaixa(pad, E.padFiltro || 1600);
  for (let i = 0; i < L.length; i++) { L[i] += pad[i] * 1.0; Rr[i] += pad[i] * 1.0; }
  // fade de saída e limitador suave
  const fadeIni = Math.max(0, duracao - 1.2);
  for (let i = 0; i < L.length; i++) {
    const t = i / SR;
    const g = t < 0.4 ? t / 0.4 : t > fadeIni ? Math.max(0, 1 - (t - fadeIni) / 1.6) : 1;
    L[i] = Math.tanh(L[i] * g * 1.2) * 0.8;
    Rr[i] = Math.tanh(Rr[i] * g * 1.2) * 0.8;
  }
  return { L, R: Rr, bpm, beat, bar };
}
