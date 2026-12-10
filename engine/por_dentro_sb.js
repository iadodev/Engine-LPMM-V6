// V5 "por dentro" no storyboard: os verbos curtos viram itens comuns (roda no Node e no navegador, na expansão).
// Nos objetos com partes (npm run catalogo -- lista pordentro):
//   "dentro": true | {de, ate} | [[t, 0..1]]          casca fantasma + câmera mergulha + fundo escurecido
//   "rotulos": true | ["boia","vedante"] | {"boia": "BOIA"}   etiqueta com linha-guia na parte, na palavra falada
//   "destacar": "boia" | true (roteiro do objeto) | ["a","b"] | [[t, "parte"]]   acende a parte, o resto vira fantasma
//   "funcionar": true | 0.5 (velocidade) | {de, ate, velocidade} | [[t, vel]]   ciclo animado (0 = pausa)
//   "fluxo_interno": true | "agua" | ["agua"]      partículas pelo caminho interno (cano, fio, veia, duto)
//   "camadas": true | {de, ate} | [[t, 0..2]]       descasca: casca, depois estrutura
// Na cena: "passos": ["abre", "desce", "enche"] (lista numerada que entra na palavra) e "mergulho" (receita "escala").
// O que for escrito à mão sempre vence (câmera manual, chaves prontas).

import * as THREE from 'three';
import { SCENERY, makeScenery, sceneryBox } from '../assets/index.js';
import { instanteDe } from './diretor.js';
import { DEG, norm3 } from './util.js';

export const VERBOS_POR_DENTRO = ['dentro', 'rotulos', 'destacar', 'funcionar', 'fluxo_interno', 'camadas'];
const ehChaves = (v) => Array.isArray(v) && v.length > 0 && Array.isArray(v[0]);
const lista = (v) => (v === undefined || v === null || v === false ? [] : Array.isArray(v) ? v : [v]);
const r2 = (x) => +x.toFixed(2);
const janela = (v, c) => (v && typeof v === 'object' && !Array.isArray(v) ? [v.de ?? c.inicio, v.ate ?? c.fim] : [c.inicio, c.fim]);
const sem = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// câmeras escritas à mão (ou por receita) antes do diretor: o mergulho do "dentro" não passa por cima delas
export function marcarCamerasManuais(sb) { for (const c of sb.cenas) if (c.camera) c._camMao = true; }

// palavra falada que casa com um texto (1ª palavra com 4+ letras ou o nome da parte)
function falada(textos, c, palavras) {
  for (const tx of textos) {
    const termo = sem(tx).replace(/_/g, ' ').split(/[^a-z]+/).find((w) => w.length >= 4) || sem(tx).replace(/_/g, ' ').split(' ')[0];
    if (!termo) continue;
    const t = instanteDe(termo, c, palavras);
    if (t !== null) return t;
  }
  return null;
}

const TAM = new Map();
function medida(asset, params) {
  const ch = `${asset}|${JSON.stringify(params || {})}`;
  if (!TAM.has(ch)) {
    let r = { max: 2, cy: 1, s: [2, 2, 2] };
    try { const b = sceneryBox(makeScenery(asset, params || {})); const s = b.getSize(new THREE.Vector3()); r = { max: Math.max(s.x, s.y, s.z) || 1, cy: (b.min.y + b.max.y) / 2, s: [s.x, s.y, s.z] }; } catch { /* asset sem medida */ }
    TAM.set(ch, r);
  }
  return TAM.get(ch);
}

// caixa das partes principais ("foco" do objeto, ex.: o quadro e não a parede): [cx, cy, cz, sx, sy, sz]
const FOCO = new Map();
function caixaFoco(asset, params) {
  const def = SCENERY[asset];
  if (!def?.foco) return null;
  const ch = `${asset}|${JSON.stringify(params || {})}`;
  if (!FOCO.has(ch)) {
    let r = null;
    try {
      const g = makeScenery(asset, params || {});
      g.updateMatrixWorld(true);
      const b = new THREE.Box3();
      for (const n of def.foco) if (g.userData.partes?.[n]) b.union(new THREE.Box3().setFromObject(g.userData.partes[n].obj));
      if (!b.isEmpty()) { const c = b.getCenter(new THREE.Vector3()); const s = b.getSize(new THREE.Vector3()); r = [c.x, c.y, c.z, s.x, s.y, s.z].map((v) => +v.toFixed(3)); }
    } catch { /* sem foco */ }
    FOCO.set(ch, r);
  }
  return FOCO.get(ch);
}

// câmera do mergulho: chega perto até o objeto ocupar ~60% da largura (sobra lugar para os rótulos dos lados) e
// caber na faixa [y0, y1] da altura (acima da legenda); "subir" leva o centro dele para essa faixa
function encaixe(asset, params, [y0, y1] = [0.08, 0.68]) {
  const foco = caixaFoco(asset, params);
  const [sx, sy, sz] = foco ? foco.slice(3) : medida(asset, params).s;
  const R = (Math.max(sx, sy, sz) / 2) * 1.15; // plano geral (engine/camera.js)
  const largura = (0.9 * sx + 0.44 * sz) / 2 / (R * 0.62);
  const altura = (sy + 0.2 * sz) / 2 / (R * 1.78 * (y1 - y0)); // 1,78 = altura/largura visível em 9:16 com fov 38
  const a = r2(Math.min(1.6, Math.max(0.5, largura, altura)));
  return { plano: 'geral', aproxima: [r2(a * 1.35), a], subir: r2(0.5 - (y0 + y1) / 2), ...(foco ? { caixa: foco } : {}) };
}

export function expandirPorDentro(c, { palavras = [], avisos = [] } = {}) {
  const camMao = c._camMao;
  delete c._camMao;
  const dur = c.fim - c.inicio;
  const P0 = `Cena ${c.inicio}s`;
  let mergulhou = false;
  let enquadrou = false;
  const faixa = c.passos || (c.elementos || []).some((e) => e.tipo === 'lista') ? [0.25, 0.68] : undefined; // lista no alto
  for (const o of c.objetos || []) {
    const usa = VERBOS_POR_DENTRO.filter((k) => o[k] !== undefined && o[k] !== false);
    if (!usa.length) continue;
    const def = SCENERY[o.asset];
    if (!def?.partes) {
      avisos.push(`${P0}: "${o.id}" (${o.asset}) não tem partes; ${usa.join('/')} ignorado (objetos com partes: npm run catalogo -- lista pordentro; ou use corte/raiox).`);
      for (const k of usa) delete o[k];
      continue;
    }
    const P = Object.fromEntries(def.partes.map((p) => [p.nome, p]));
    const nomes = Object.keys(P);
    const existe = (n) => { if (P[n]) return true; avisos.push(`${P0}: "${o.id}" não tem a parte "${n}" (partes: ${nomes.join(', ')}).`); return false; };
    // instante de cada parte: quando a fala diz o nome dela; senão, espalhado pela cena
    const quando = (n, i, tot) => falada([P[n].rotulo, n], c, palavras) ?? c.inicio + dur * (0.18 + (0.62 * i) / Math.max(1, tot));
    const roteiro = def.roteiro.filter((n) => P[n]).slice(0, 6);

    // ---- funcionar ----
    let ini = null;
    let vel = 0;
    if (o.funcionar !== undefined && o.funcionar !== false && !ehChaves(o.funcionar)) {
      const f = o.funcionar;
      const [a, b] = janela(f, c);
      vel = typeof f === 'number' ? f : f.velocidade ?? 1;
      o.funcionar = [[r2(a), vel], ...(b < c.fim - 0.05 ? [[r2(b), vel], [r2(b + 0.25), 0]] : [])];
      ini = a;
    } else if (ehChaves(o.funcionar) && o.funcionar.length === 1) { ini = o.funcionar[0][0]; vel = o.funcionar[0][1]; }

    // ---- fluxo interno (caminho do asset levado para o mundo: posição, giro e escala do objeto) ----
    if (o.fluxo_interno !== undefined && o.fluxo_interno !== false) {
      const fx = o.fluxo_interno;
      const pedidos = fx === true ? Object.keys(def.fluxos || {}) : typeof fx === 'object' && !Array.isArray(fx) ? Object.keys(fx) : lista(fx);
      const [px, py, pz] = norm3(o.pos || [0, 0], 0);
      const g = (o.giro || 0) * DEG;
      const s = o.escala || 1;
      const mundo = ([x, y, z]) => [r2(px + (x * Math.cos(g) + z * Math.sin(g)) * s), r2(py + y * s), r2(pz + (-x * Math.sin(g) + z * Math.cos(g)) * s)];
      c.fluxos ||= [];
      for (const nome of pedidos) {
        const f = def.fluxos?.[nome];
        if (!f) { avisos.push(`${P0}: "${o.id}" não tem o fluxo "${nome}" (fluxos: ${Object.keys(def.fluxos || {}).join(', ') || 'nenhum'}).`); continue; }
        const [material, pts, op = {}] = f;
        const extra = typeof fx === 'object' && !Array.isArray(fx) && typeof fx[nome] === 'object' ? fx[nome] : {};
        const base = { material, caminho: pts.map(mundo), velocidade: r2(1.2 * s), dispersao: r2((op.disp ?? 0.012) * s), espalha: r2(0.02 * s), ...(op.tam ? { tamanho: r2(op.tam * s) } : {}), ...(op.taxa ? { taxa: op.taxa } : {}), ...extra };
        // com "funcionar" constante, o fluxo acompanha as fases do ciclo (água só desce quando o vedante abre)
        if (op.fases && ini !== null && vel > 0 && !extra.de) {
          const per = (def.periodo || 4) / vel;
          for (let n = 0; ini + n * per < c.fim; n++) {
            for (const [fa, fb] of op.fases) {
              const de = ini + n * per + fa / vel;
              if (de < c.fim - 0.1) c.fluxos.push({ ...base, de: r2(de), ate: r2(Math.min(c.fim, ini + n * per + fb / vel)) });
            }
          }
        } else c.fluxos.push({ ...base, de: extra.de ?? c.inicio, ate: extra.ate ?? c.fim });
      }
      delete o.fluxo_interno;
    }

    // ---- rótulos (etiquetas com linha-guia; o motor arruma para não cobrir a legenda nem outro rótulo) ----
    let rotMiolo = false;
    if (o.rotulos !== undefined && o.rotulos !== false) {
      const r = o.rotulos;
      const pares = r === true ? roteiro.map((n) => [n, P[n].rotulo])
        : Array.isArray(r) ? r.filter(existe).map((n) => [n, P[n].rotulo])
          : Object.entries(r).filter(([n]) => existe(n)).map(([n, tx]) => [n, String(tx)]);
      if (pares.length > 7) avisos.push(`${P0}: ${pares.length} rótulos em "${o.id}"; mais de 7 ao mesmo tempo fica ilegível (divida em cenas).`);
      c.elementos ||= [];
      pares.forEach(([n, tx], i) => {
        if (P[n].camada !== 'casca') rotMiolo = true;
        c.elementos.push({ tipo: 'etiqueta', texto: tx, ancora: o.id, parte: n, linha: true, rotulo: true, de: r2(Math.max(c.inicio, quando(n, i, pares.length) - 0.1)), ate: c.fim });
      });
      delete o.rotulos;
    }

    // ---- destacar ----
    if (o.destacar !== undefined && o.destacar !== false && !ehChaves(o.destacar)) {
      const seq = (o.destacar === true ? roteiro : lista(o.destacar)).filter(existe);
      o.destacar = seq.map((n, i) => [r2(quando(n, i, seq.length)), n]).sort((a, b) => a[0] - b[0]);
    } else if (ehChaves(o.destacar)) o.destacar.forEach((k) => k[1] && existe(k[1]));

    // ---- camadas ----
    if (o.camadas !== undefined && o.camadas !== false && !ehChaves(o.camadas)) {
      const n = ['casca', 'estrutura'].filter((cm) => def.partes.some((p) => p.camada === cm)).length || 1;
      const [a, b] = o.camadas === true ? [c.inicio + dur * 0.15, c.inicio + dur * 0.85] : janela(o.camadas, c);
      o.camadas = [[r2(a), 0], [r2(b), n]];
    }

    // ---- dentro (sozinho quando há rótulo de peça interna ou fluxo e nada abre o objeto) ----
    const abre = ['dentro', 'corte', 'raiox', 'camadas', 'destacar', 'explodir'].some((k) => o[k] !== undefined && o[k] !== false);
    if (!abre && (rotMiolo || usa.includes('fluxo_interno'))) o.dentro = true;
    if (o.dentro !== undefined && o.dentro !== false && !ehChaves(o.dentro)) {
      const [a, b] = janela(o.dentro, c);
      o.dentro = [[r2(a), 0], [r2(a + 0.8), 1], ...(b < c.fim - 0.05 ? [[r2(b - 0.5), 1], [r2(b), 0]] : [])];
    }
    if (ehChaves(o.dentro) && !mergulhou) {
      mergulhou = true;
      (c.elementos ||= []).unshift({ tipo: 'vinheta', chaves: o.dentro, alvo: o.id, ...(caixaFoco(o.asset, o.params) ? { caixa: caixaFoco(o.asset, o.params) } : {}) });
    }
    // câmera: o 1º objeto que abre (dentro ou camadas) fica inteiro, acima da legenda
    if ((ehChaves(o.dentro) || ehChaves(o.camadas)) && !enquadrou && !camMao) {
      enquadrou = true;
      c.camera = { tipo: 'enquadrar', alvo: o.id, ...encaixe(o.asset, o.params, faixa), angulo: 26, elevacao: 12 };
      c.foco = o.id;
    }
  }

  // ---- passos: lista numerada; cada item entra quando a fala diz a 1ª palavra forte dele ----
  if (c.passos) {
    const itens = Array.isArray(c.passos) ? c.passos : c.passos.itens || [];
    (c.elementos ||= []).push({ tipo: 'lista', itens, sincronizar: true, pos: [0.5, 0.14], ...(Array.isArray(c.passos) ? {} : { titulo: c.passos.titulo }) });
    delete c.passos;
  }
  for (const e of c.elementos || []) {
    if (e.tipo !== 'lista' || !e.sincronizar) continue;
    const n = (e.itens || []).length;
    let ant = (e.de ?? c.inicio) + 0.2;
    e.revela = e.itens.map((it, i) => {
      const t = falada([it], c, palavras) ?? c.inicio + 0.4 + (i * (dur - 0.8)) / Math.max(1, n);
      ant = Math.max(t, ant + 0.25);
      return r2(ant);
    });
    e.de ??= r2(Math.max(c.inicio, e.revela[0] - 0.3));
    delete e.sincronizar;
  }

  // ---- comparar (receita): cada objeto no meio da sua metade da tela ----
  if (c.comparar) {
    const { a, b, distancia } = c.comparar;
    const oa = (c.objetos || []).find((o) => o.id === a);
    const ob = (c.objetos || []).find((o) => o.id === b);
    if (oa && ob) {
      const larg = (o) => { const { s } = medida(o.asset, o.params); return Math.max(s[0], s[2]) * (o.escala || 1); };
      const d = distancia || r2(0.625 * Math.max(larg(oa), larg(ob)) + 0.05);
      const [ax, az] = oa.pos; const [bx, bz] = ob.pos;
      const cx = (ax + bx) / 2; const cz = (az + bz) / 2;
      oa.pos = [r2(cx - d), cz]; ob.pos = [r2(cx + d), cz];
      if (!camMao) c.camera = { tipo: 'enquadrar', alvos: [a, b], plano: 'geral', aproxima: [1.05, 0.97], elevacao: 10, subir: 0.05 };
    }
    delete c.comparar;
  }

  // ---- mergulho de escala (receita "escala"): cada nível cresce até sumir e o próximo aparece dentro dele ----
  if (c.mergulho) {
    const m = c.mergulho;
    const niv = m.niveis || [];
    const a0 = m.de ?? c.inicio + 0.3;
    const w = ((m.ate ?? c.fim) - a0) / Math.max(1, niv.length);
    const Z = m.zoom ?? 2.2;
    const F = 3.2; // altura do ponto de mergulho (o objeto é escalado em volta do centro dele)
    c.objetos ||= [];
    c.textos ||= [];
    niv.forEach((nv, i) => {
      const [asset, rotulo, params] = Array.isArray(nv) ? nv : [nv.asset, nv.rotulo, nv.params];
      if (!SCENERY[asset]) { avisos.push(`${P0}: mergulho com objeto "${asset}" que não existe.`); return; }
      const md = medida(asset, params);
      const s = 1.8 / md.max;
      const ini = a0 + i * w;
      const fim = ini + w;
      const t0 = i ? ini - 0.35 : c.inicio;
      const ks = [];
      for (let k = 0; k <= 8; k++) {
        const t = t0 + ((fim - t0) * k) / 8;
        const f = Z ** ((t - ini) / w);
        ks.push([r2(t), +f.toFixed(4), [0, r2(F - md.cy * s * f), 0]]);
      }
      const ult = i === niv.length - 1;
      c.objetos.push({
        id: `${m.id || 'escala'}_${i + 1}`, asset, ...(params ? { params } : {}), escala: +s.toFixed(4), pos: [0, 0],
        anim: { suave: false, escala: ks.map(([t, f]) => [t, ult ? Math.min(f, 1.25) : f]), pos: ks.map(([t, f, p]) => [t, ult ? [0, r2(F - md.cy * s * Math.min(f, 1.25)), 0] : p]) },
        opacidade: [[r2(t0), i ? 0 : 1], [r2(t0 + 0.35), 1], ...(ult ? [] : [[r2(fim - 0.35), 1], [r2(fim), 0]])],
      });
      if (rotulo) c.textos.push({ texto: rotulo, estilo: 'destaque', de: r2(ini + 0.05), ate: r2(ult ? c.fim : fim - 0.05) });
    });
    if (!camMao) c.camera = { tipo: 'fixa', pos: [0, F, 6.5], olha: [0, F - 0.5, 0] }; // olha abaixo do centro: o objeto fica acima da legenda
    delete c.mergulho;
  }
}
