// Autoteste da V6 (personagens): pé de apoio sem deslizar (fase pela distância + pé cravado), V1–V5 com a mesma
// pose de antes, pedestres da vida sem se atravessar, arquibancada com ≤ 3 malhas e tudo determinístico.
// Roda sozinho (node tests/v6/personagens.mjs, sai ≠ 0 se falhar; --medir imprime os números) ou por testarPersonagensV6().
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { construirCena, atualizarCena } from '../../engine/cena.js';
import { criarVida } from '../../engine/vida.js';
import { MUNDOS } from '../../engine/mundos.js';
import { DIMS, CLIPS, makeScenery, updateScenery } from '../../assets/index.js';
import { tempoLocal } from '../../assets/animations/animator.js';
import { Canvas2D } from '../../tools/canvas2d.mjs';

// hash das matrizes de mundo da cena POSE_V5 (versao 5) medido no código de antes da V6.6 (commit f610da8)
const ASSINATURA_V5 = '3cb3022c6cffe7e7654f5db9322c48dae4904223';

const ctxCena = (versao) => ({ scene: new THREE.Scene(), versao, lotes: false, cameraEm: () => ({ pos: new THREE.Vector3(0, 3, 12), look: new THREE.Vector3() }) });
const POSE_V5 = {
  inicio: 0, fim: 8,
  personagens: [
    { id: 'a', preset: 'homem', pos: [0, 0], movimentos: [{ de: 0.5, ate: 4, para: [0, 5] }, { de: 4, ate: 6, caminho: [[2, 6], [3, 8]] }], acoes: [{ clip: 'talk', de: 1, ate: 3, camada: 1, mascara: ['head', 'face'] }] },
    { id: 'b', preset: 'crianca', pos: [2, 0], movimentos: [{ de: 0, ate: 3, para: [2, 9], clip: 'run', curva: 'suave' }] },
  ],
  multidoes: [{ n: 4, acao: 'walk', area: [-6, -6, 6, 6], semente: 3 }],
};
export function assinaturaPoses(versao = 5) {
  const cena = construirCena(POSE_V5, ctxCena(versao));
  const h = createHash('sha1');
  for (const t of [0, 0.37, 1.1, 2.5, 3.99, 4.6, 5.8, 7]) {
    atualizarCena(cena, t, []);
    cena.grp.updateMatrixWorld(true);
    cena.grp.traverse((o) => h.update(o.matrixWorld.elements.map((v) => v.toFixed(6)).join(',')));
  }
  return h.digest('hex');
}

// deslize do pé: maior deslocamento horizontal do tornozelo dentro de cada apoio
//  - por fase: janela de apoio pleno do clip (|ciclo − meio| ≤ 0,25; meio do esquerdo 0,5 e do direito 0)
//  - por contato: tornozelo encostado no chão (até 3 mm acima da altura do pé)
export function deslizePe(versao, movs, preset = 'homem', hz = 120) {
  const cena = construirCena({ inicio: 0, fim: 10, personagens: [{ id: 'p', preset, pos: [0, 0], movimentos: movs }] }, ctxCena(versao));
  const ent = cena.ents.p; const ch = ent.ch; const P = new THREE.Vector3();
  const fim = movs.at(-1).ate; const chao = DIMS.foot * ch.heightScale + 0.003;
  const am = { L: [], R: [] };
  for (let q = 0; q <= fim * hz; q++) {
    const t = q / hz;
    atualizarCena(cena, t, []);
    ch.root.updateMatrixWorld(true);
    const seg = ent.camadas[0].find((g) => t >= g.start && t < g.end);
    const ciclo = seg ? tempoLocal(seg, t) / CLIPS[seg.clip].duration : null;
    for (const s of ['L', 'R']) { ch.joints['foot' + s].getWorldPosition(P); am[s].push([t, P.x, P.y, P.z, ciclo]); }
  }
  const pior = (grupos) => grupos.filter((g) => g.length > 4).map((g) => Math.max(...g.map((v) => Math.hypot(v[1] - g[0][1], v[3] - g[0][3]))));
  const r = { fase: [], contato: [] };
  for (const s of ['L', 'R']) {
    const m0 = s === 'L' ? 0.5 : 0; const fases = new Map(); const contatos = []; let g = null;
    for (const v of am[s]) {
      if (v[0] < 0.4 || v[0] > fim - 0.4) continue; // entrada e saída misturam com o repouso
      if (v[4] !== null) { const meio = Math.round(v[4] - m0) + m0; if (Math.abs(v[4] - meio) <= 0.25) (fases.get(meio) || fases.set(meio, []).get(meio)).push(v); }
      if (v[2] < chao) (g ||= []).push(v); else if (g) { contatos.push(g); g = null; }
    }
    if (g) contatos.push(g);
    r.fase.push(...pior([...fases.values()])); r.contato.push(...pior(contatos));
  }
  const res = (l) => ({ passos: l.length, medio: l.reduce((a, b) => a + b, 0) / (l.length || 1), max: Math.max(0, ...l) });
  return { fase: res(r.fase), contato: res(r.contato) };
}
export const CASOS_PE = {
  'andar reto': { movs: [{ de: 0, ate: 6, para: [0, 7.5] }] },
  'andar acelerando (curva suave)': { movs: [{ de: 0, ate: 6, para: [0, 7.5], curva: 'suave' }] },
  'andar em curva': { movs: [{ de: 0, ate: 6, caminho: [[3, 3], [0, 6], [-3, 8]] }] },
  'criança andando': { movs: [{ de: 0, ate: 5, para: [4, 4] }], preset: 'crianca' },
  'correr (por contato: tem fase de voo)': { movs: [{ de: 0, ate: 4, para: [0, 14], clip: 'run' }], contato: true },
};

// vida com população alta na cidade: posições de todos (com e sem desvio) em t
export function montarVida(versao = 6, populacao = 1.5) {
  const g = new THREE.Group();
  const semDocumento = typeof globalThis.document === 'undefined';
  if (semDocumento) globalThis.document = { createElement: () => new Canvas2D() }; // canvas sem navegador, como o exportador
  const ctxMundo = { animar: [], vegetacao: 1, fixo: true, v4: true, variacao: 0 };
  try { MUNDOS.cidade(g, ctxMundo); } finally { if (semDocumento) delete globalThis.document; }
  const cena = { grp: new THREE.Group(), ents: {}, def: { inicio: 0, fim: 20 } };
  const ctx = { versao, lotes: false, layoutAtual: () => ctxMundo.rotas, fundoDe: () => 'cidade', cameraEm: () => ({ pos: new THREE.Vector3(0, 3, 14), look: new THREE.Vector3(0, 1, 0) }) };
  const vida = criarVida(cena, ctx, { populacao, detalhe: 'alto' });
  vida(0);
  return { vida, dados: cena.grp.children.find((o) => o.name === 'vida').userData.vida };
}
export function menorDistancia(dados, quadros = 600, fps = 30, cru = false) {
  let menor = Infinity; let pares = 0;
  for (let q = 0; q < quadros; q++) {
    const ps = dados.posicoesEm(q / fps, cru).filter(Boolean).filter((p) => p.tipo !== 'sentado');
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      const d = Math.hypot(ps[i].x - ps[j].x, ps[i].z - ps[j].z);
      if (d < menor) menor = d;
      if (d < 0.4) pares++;
    }
  }
  return { menor, pares };
}

const malhasDe = (g) => { const l = []; g.traverse((o) => { if (o.isMesh) l.push(o); }); return l; };
const matrizes = (g) => malhasDe(g).filter((o) => o.isInstancedMesh).map((o) => Array.from(o.instanceMatrix.array.subarray(0, o.count * 16)).join(',')).join('|');

function casosPersonagens({ medir = false } = {}) {
  const casos = [];
  const ok = (nome, cond) => casos.push([nome, !!cond]);
  // (1) pé de apoio cravado: < 2 cm por passo
  for (const [nome, c] of Object.entries(CASOS_PE)) {
    const v6 = deslizePe(6, c.movs, c.preset);
    const m = c.contato ? v6.contato : v6.fase;
    if (medir) { const v5 = deslizePe(5, c.movs, c.preset); console.log(`  ${nome}: V5 ${(v5.fase.medio * 100).toFixed(1)} cm (máx ${(v5.fase.max * 100).toFixed(1)}) → V6 ${(m.medio * 100).toFixed(2)} cm (máx ${(m.max * 100).toFixed(2)}) em ${m.passos} apoios`); }
    ok(`(1) pé sem deslizar: ${nome} (máx ${(m.max * 100).toFixed(2)} cm em ${m.passos} apoios)`, m.passos >= 6 && m.max < 0.02);
  }
  // (2) sem "versao": 6 a pose é a de antes (mesmas matrizes); e a V6 muda de fato
  const a5 = assinaturaPoses(5);
  if (medir) console.log(`  assinatura V5: ${a5}`);
  ok('(2) V1–V5: mesmas poses de antes da V6', a5 === ASSINATURA_V5);
  ok('(2b) V6 muda a pose (pé cravado)', assinaturaPoses(6) !== a5);
  // (3) pedestres: ninguém a menos de 0,4 m em 600 quadros com população alta
  const { dados } = montarVida(6, 1.5);
  const com = menorDistancia(dados);
  if (medir) { const sem = menorDistancia(dados, 600, 30, true); console.log(`  pedestres (${dados.pessoas.length}): sem desvio ${sem.pares} pares < 0,4 m (menor ${sem.menor.toFixed(2)} m) → com desvio ${com.pares} (menor ${com.menor.toFixed(2)} m)`); }
  ok(`(3) pedestres a ≥ 0,4 m (menor ${com.menor.toFixed(3)} m, ${dados.pessoas.length} pessoas)`, com.pares === 0 && dados.pessoas.length >= 40);
  // (4) arquibancada: 2 mil torcedores em ≤ 3 malhas
  const arq = makeScenery('arquibancada', { torcedores: 2000, fileiras: 28 });
  const ms = malhasDe(arq);
  const n = ms.reduce((s, o) => s + (o.isInstancedMesh ? o.count : 0), 0);
  ok(`(4) arquibancada: ${n} torcedores em ${ms.length} malhas`, n === 2000 && ms.length <= 3);
  // (5) determinismo: t fora de ordem dá o mesmo resultado (cena V6, vida e torcida)
  const pe = (cena, t) => { atualizarCena(cena, t, []); cena.grp.updateMatrixWorld(true); return cena.ents.a.ch.joints.footL.matrixWorld.elements.join(','); };
  const c1 = construirCena(POSE_V5, ctxCena(6)); const c2 = construirCena(POSE_V5, ctxCena(6));
  const ref = pe(c1, 2.3); pe(c2, 5.1); pe(c2, 0.2);
  const vA = JSON.stringify(dados.posicoesEm(7.3)); dados.posicoesEm(15); dados.posicoesEm(1);
  const arq2 = makeScenery('arquibancada', { torcedores: 2000, fileiras: 28 });
  updateScenery(arq, 3.37); updateScenery(arq2, 9); updateScenery(arq2, 0.5); updateScenery(arq2, 3.37);
  ok('(5) determinismo com t fora de ordem (pé, pedestres e torcida)', ref === pe(c2, 2.3) && vA === JSON.stringify(montarVida(6, 1.5).dados.posicoesEm(7.3)) && matrizes(arq) === matrizes(arq2));
  return casos;
}

export function testarPersonagensV6() {
  return casosPersonagens().filter(([, c]) => !c).map(([n]) => n);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const casos = casosPersonagens({ medir: process.argv.includes('--medir') });
  for (const [n, c] of casos) console.log(`${c ? '✓' : '✗'} ${n}`);
  const falhas = casos.filter(([, c]) => !c).length;
  console.log(falhas ? `${falhas} falha(s)` : 'personagens V6: tudo certo');
  process.exit(falhas ? 1 : 0);
}
