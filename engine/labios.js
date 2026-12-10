// Sincronização labial V4: formas de boca por letra (visemas), inclusive consoantes que FECHAM a boca (m, b, p),
// dentes no lábio (f, v) e sibilantes (s, z, x). Transição suave entre sons (coarticulação) e entre palavras
// (a boca não "estala" fechada em pausas curtas). Função pura do tempo: render exato em qualquer ordem.
// Usada nas cenas de storyboards "versao": 4. A V3 continua com bocaNaFala (engine/cena.js).

const V = {
  a: [1, 1.15], e: [0.7, 1.3], i: [0.45, 1.4], o: [0.85, 0.75], u: [0.6, 0.6], y: [0.45, 1.4], w: [0.6, 0.6],
  m: [0.0, 1.0], b: [0.0, 1.0], p: [0.0, 1.0], f: [0.12, 1.15], v: [0.12, 1.15], s: [0.16, 1.3], z: [0.16, 1.3], x: [0.18, 1.2], c: [0.25, 1.2],
  l: [0.32, 1.1], n: [0.28, 1.1], t: [0.24, 1.15], d: [0.28, 1.15], r: [0.36, 1.05], g: [0.34, 1.05], k: [0.3, 1.1], j: [0.2, 1.2], q: [0.3, 1.0], h: [0.3, 1.0],
};
const PESO = (c) => ('aeiouyw'.includes(c) ? 1.4 : 'mbp'.includes(c) ? 0.8 : 1);
const cache = new Map();
function visemas(palavra) {
  let v = cache.get(palavra);
  if (v) return v;
  let s = palavra.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
  s = s.replace(/^h/, '').replace(/ch/g, 'x').replace(/lh/g, 'l').replace(/nh/g, 'n').replace(/rr/g, 'r').replace(/ss/g, 's').replace(/qu/g, 'k').replace(/ç/g, 's');
  if (!s) s = 'a';
  const itens = [...s].map((c) => ({ v: V[c] || [0.3, 1], w: PESO(c) }));
  const total = itens.reduce((a, b) => a + b.w, 0);
  let acc = 0;
  v = itens.map((x) => { const r = { v: x.v, a: acc / total, b: (acc + x.w) / total }; acc += x.w; return r; });
  cache.set(palavra, v);
  return v;
}
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const sm = (x) => x * x * (3 - 2 * x);
const FECHADA = [0.03, 1];

function formaNaPalavra(w, k) {
  const vs = visemas(w.palavra);
  let i = vs.findIndex((x) => k < x.b);
  if (i < 0) i = vs.length - 1;
  const cur = vs[i]; const prox = vs[i + 1];
  const u = (k - cur.a) / Math.max(1e-4, cur.b - cur.a);
  // coarticulação: nos últimos 40% de cada som a boca já vai para o próximo
  let f = prox && u > 0.6 ? mix(cur.v, prox.v, sm((u - 0.6) / 0.4)) : cur.v;
  const enfase = /[!]$/.test(w.palavra) || (w.palavra.length > 2 && w.palavra === w.palavra.toUpperCase()) ? 1.15 : 1;
  f = [Math.min(1.1, f[0] * enfase), f[1]];
  return f;
}

export function bocaNaFalaV4(palavras, t) {
  const n = palavras.length;
  if (!n) return { abre: 0.03, largura: 1 };
  let lo = 0; let hi = n - 1; let idx = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (palavras[mid].inicio <= t) { idx = mid; lo = mid + 1; } else hi = mid - 1; }
  let forma;
  if (idx >= 0 && t < palavras[idx].fim) {
    const w = palavras[idx];
    const k = (t - w.inicio) / Math.max(0.04, w.fim - w.inicio);
    forma = formaNaPalavra(w, k);
    // ataque suave no começo da palavra que vem depois de silêncio
    const ant = palavras[idx - 1];
    if ((!ant || w.inicio - ant.fim > 0.18) && t - w.inicio < 0.06) forma = mix(FECHADA, forma, sm((t - w.inicio) / 0.06));
  } else {
    const ant = idx >= 0 ? palavras[idx] : null; const prox = palavras[idx + 1];
    const fimAnt = ant ? formaNaPalavra(ant, 0.999) : FECHADA;
    const iniProx = prox ? formaNaPalavra(prox, 0) : FECHADA;
    const gap = ant && prox ? prox.inicio - ant.fim : Infinity;
    if (gap < 0.18) {
      // pausa curta: a boca passa direto, entreaberta
      const k = (t - ant.fim) / Math.max(1e-3, gap);
      forma = mix(fimAnt, iniProx, sm(k));
      forma[0] = Math.max(forma[0] * 0.8, 0.08);
    } else if (ant && t - ant.fim < 0.12) forma = mix(fimAnt, FECHADA, sm((t - ant.fim) / 0.12));
    else if (prox && prox.inicio - t < 0.05) forma = mix(FECHADA, iniProx, sm(1 - (prox.inicio - t) / 0.05) * 0.5);
    else forma = FECHADA;
  }
  return { abre: 0.03 + 0.82 * forma[0], largura: forma[1] };
}
