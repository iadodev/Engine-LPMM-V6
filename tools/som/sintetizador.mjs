// Sintetizador mínimo em JS puro (sem dependências): osciladores, ruído, envelopes, filtros e WAV.
// Tudo determinístico (com semente), para o mesmo vídeo sempre ter o mesmo som.

import fs from 'node:fs';

export const SR = 44100;
const TAU = Math.PI * 2;

export function rng(seed = 1) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const novo = (seg) => new Float32Array(Math.max(1, Math.ceil(seg * SR)));
export const nota = (n) => 440 * 2 ** ((n - 69) / 12); // número MIDI → Hz

const ONDAS = {
  seno: (p) => Math.sin(TAU * p),
  triangulo: (p) => { const x = p - Math.floor(p); return 4 * Math.abs(x - 0.5) - 1; },
  serra: (p) => 2 * (p - Math.floor(p)) - 1,
  quadrada: (p) => (p - Math.floor(p) < 0.5 ? 0.8 : -0.8),
};

// envelope ADSR (segundos) → ganho no instante t (t relativo ao início da nota de duração dur)
export function adsr(t, dur, a = 0.005, d = 0.1, s = 0.6, r = 0.1) {
  if (t < 0) return 0;
  if (t < a) return t / a;
  if (t < a + d) return 1 - (1 - s) * ((t - a) / d);
  if (t < dur) return s;
  if (t < dur + r) return s * (1 - (t - dur) / r);
  return 0;
}

// soma um tom no buffer: freq pode variar (freqFim, curva exponencial), com vibrato e envelope
export function tom(out, t0, dur, o = {}) {
  const { freq = 440, freqFim = freq, onda = 'seno', vol = 0.3, a = 0.005, d = 0.08, s = 0.7, r = 0.08, vibrato = 0, vibFreq = 5, harm = null } = o;
  const f = ONDAS[onda] || ONDAS.seno;
  const i0 = Math.floor(t0 * SR);
  const n = Math.ceil((dur + r) * SR);
  let fase = 0;
  for (let i = 0; i < n; i++) {
    const idx = i0 + i;
    if (idx < 0 || idx >= out.length) continue;
    const t = i / SR;
    const k = Math.min(1, t / Math.max(1e-4, dur));
    const fr = freq * (freqFim / freq) ** k * (1 + vibrato * Math.sin(TAU * vibFreq * t));
    fase += fr / SR;
    let v = f(fase);
    if (harm) for (let h = 0; h < harm.length; h++) v += harm[h] * Math.sin(TAU * fase * (h + 2));
    out[idx] += v * vol * adsr(t, dur, a, d, s, r);
  }
}

// ruído com filtro passa-baixa variável (corte de cutIni → cutFim) e envelope
export function ruido(out, t0, dur, o = {}) {
  const { vol = 0.3, cutIni = 4000, cutFim = cutIni, a = 0.005, d = 0.05, s = 0.6, r = 0.05, passaAlta = 0, semente = 1 } = o;
  const rnd = rng(semente);
  const i0 = Math.floor(t0 * SR);
  const n = Math.ceil((dur + r) * SR);
  let lp = 0;
  let hpPrev = 0;
  let hpOut = 0;
  for (let i = 0; i < n; i++) {
    const idx = i0 + i;
    const t = i / SR;
    const k = Math.min(1, t / Math.max(1e-4, dur));
    const fc = cutIni * (cutFim / cutIni) ** k;
    const al = 1 - Math.exp((-TAU * fc) / SR);
    const x = rnd() * 2 - 1;
    lp += al * (x - lp);
    let y = lp;
    if (passaAlta) {
      const c = Math.exp((-TAU * passaAlta) / SR);
      hpOut = c * (hpOut + y - hpPrev);
      hpPrev = y;
      y = hpOut;
    }
    if (idx >= 0 && idx < out.length) out[idx] += y * vol * adsr(t, dur, a, d, s, r);
  }
}

// filtro passa-baixa simples no buffer inteiro (suaviza)
export function passaBaixa(x, fc) {
  const al = 1 - Math.exp((-TAU * fc) / SR);
  let y = 0;
  for (let i = 0; i < x.length; i++) { y += al * (x[i] - y); x[i] = y; }
  return x;
}

// mistura b dentro de a a partir de t0 (segundos), com volume
export function somar(a, b, t0 = 0, vol = 1) {
  const i0 = Math.round(t0 * SR);
  for (let i = 0; i < b.length; i++) { const j = i0 + i; if (j >= 0 && j < a.length) a[j] += b[i] * vol; }
  return a;
}

export function pico(x) { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); return m; }
export function normalizar(x, alvo = 0.9) { const m = pico(x); if (m > 1e-6) { const k = alvo / m; for (let i = 0; i < x.length; i++) x[i] *= k; } return x; }

// grava WAV 16 bits (mono ou estéreo)
export function gravarWav(arquivo, esquerda, direita = null) {
  const canais = direita ? 2 : 1;
  const n = esquerda.length;
  const buf = Buffer.alloc(44 + n * canais * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * canais * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(canais, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * canais * 2, 28); buf.writeUInt16LE(canais * 2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * canais * 2, 40);
  let o = 44;
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(esquerda[i] * 32767))), o); o += 2;
    if (direita) { buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(direita[i] * 32767))), o); o += 2; }
  }
  fs.writeFileSync(arquivo, buf);
}
