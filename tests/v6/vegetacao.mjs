// Autoteste da V6 (vegetação): V1–V5 intocados (mesmas matrizes e cores), bosques e clareiras, grama mais densa
// perto do foco, determinismo, custo por perfil e o espelho JS da fórmula do vento com rajadas.
// Roda sozinho (node tests/v6/vegetacao.mjs, sai ≠ 0 se falhar; --custo imprime a tabela) ou por testarVegetacaoV6().
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { Canvas2D } from '../../tools/canvas2d.mjs';
import * as V from '../../engine/vegetacao.js';
import { MUNDOS } from '../../engine/mundos.js';
import { MUNDOS_V4 } from '../../engine/mundos_v4.js';
import { PERFIS } from '../../engine/desempenho.js';

// hash (instâncias de vegetação: chave do material, matrizes e cores) medido no código de antes da V6 (commit 3c95873)
const ASSINATURA_V5 = {
  plantar: '53:212678cd22c6cee82f5c5544660809e97c50fdd4',
  vegetar: '53:e35734c475f1857842b5f4e8b69e02616c75126e',
  floresta: '78:15e9906b60abb8eb3a45cd5fe84ad7da0040b079',
  fazenda: '51:0104cbc5d0be7f5f5f5258819b214f0c84b4ea5e',
  montanhas: '66:976e852d592113ec4e3556b24c50029bedcf2a6c',
  floresta_temperada: '66:725997b38c9689f38fbed4850fad02dd1615f53f',
};
const ehVeg = (o) => o.isInstancedMesh && /vento/.test(o.material.customProgramCacheKey?.() || '');
const ctxMundo = (v6, vegetacao = 1) => ({ animar: [], vegetacao, fixo: true, v4: true, variacao: 0, ...(v6 ? { v6: true } : {}) });
const CENARIOS = {
  plantar: (g, v6) => { const c = { animar: [], v6 }; V.plantar(g, c, { n: 40, semente: 5 }); V.plantar(g, c, { especies: ['capim', 'flores'], n: 80, semente: 6, distMin: 1.2 }); },
  vegetar: (g, v6) => V.vegetar(g, { animar: [], v6 }, {}),
  floresta: (g, v6, veg) => MUNDOS.floresta(g, ctxMundo(v6, veg)),
  fazenda: (g, v6, veg) => MUNDOS.fazenda(g, ctxMundo(v6, veg)),
  montanhas: (g, v6, veg) => MUNDOS_V4.montanhas(g, ctxMundo(v6, veg)),
  floresta_temperada: (g, v6, veg) => MUNDOS_V4.floresta_temperada(g, ctxMundo(v6, veg)),
};
const montar = (nome, v6, veg = 1) => { const g = new THREE.Group(); CENARIOS[nome](g, v6, veg); return g; };
function assinatura(g) {
  const h = createHash('sha1'); let n = 0;
  g.traverse((o) => { if (ehVeg(o)) { n++; h.update(o.material.customProgramCacheKey()); h.update(Buffer.from(o.instanceMatrix.array.buffer)); if (o.instanceColor) h.update(Buffer.from(o.instanceColor.array.buffer)); } });
  return `${n}:${h.digest('hex')}`;
}
// instâncias, desenhos (malhas instanciadas) e triângulos da vegetação (geometrias não indexadas)
function custo(g) {
  const r = { instancias: 0, desenhos: 0, triangulos: 0 };
  g.traverse((o) => { if (ehVeg(o)) { r.desenhos++; r.instancias += o.count; r.triangulos += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * o.count; } });
  return r;
}
// índice de dispersão (variância/média) das contagens numa grade de células de lado L
function dispersao(pts, area, L) {
  const nx = Math.floor((area[2] - area[0]) / L); const nz = Math.floor((area[3] - area[1]) / L);
  const cel = new Array(nx * nz).fill(0);
  for (const [x, z] of pts) { const i = Math.floor((x - area[0]) / L); const j = Math.floor((z - area[1]) / L); if (i >= 0 && i < nx && j >= 0 && j < nz) cel[i * nz + j]++; }
  const media = cel.reduce((s, c) => s + c, 0) / cel.length;
  return cel.reduce((s, c) => s + (c - media) ** 2, 0) / cel.length / (media || 1);
}
export const PERFIS_CUSTO = ['economico', 'equilibrado', 'alto', 'ultra'];
export function tabelaCusto(mundos = ['floresta', 'fazenda', 'montanhas', 'floresta_temperada']) {
  const linhas = [];
  for (const nome of mundos) for (const p of PERFIS_CUSTO) linhas.push({ mundo: nome, perfil: p, v5: custo(montar(nome, false, PERFIS[p].vegetacao)), v6: custo(montar(nome, true, PERFIS[p].vegetacao)) });
  return linhas;
}

function casosVegetacao() {
  const casos = [];
  const ok = (nome, cond) => casos.push([nome, !!cond]);
  const semDocumento = typeof globalThis.document === 'undefined';
  if (semDocumento) globalThis.document = { createElement: () => new Canvas2D() }; // canvas sem navegador, como o exportador
  try {
    // (1) sem v6 nada muda
    const difV5 = Object.keys(ASSINATURA_V5).filter((k) => assinatura(montar(k, false)) !== ASSINATURA_V5[k]);
    ok(`V1–V5: mesmas matrizes e cores de antes em ${Object.keys(ASSINATURA_V5).length} cenários${difV5.length ? ` (mudou: ${difV5.join(', ')})` : ''}`, !difV5.length);
    const chaves = (v6) => { const s = new Set(); montar('floresta', v6).traverse((o) => { if (ehVeg(o)) s.add(o.material.customProgramCacheKey()); }); return [...s].sort().join(); };
    ok('V5 usa o material de vento antigo; V6 o de rajadas', chaves(false) === 'ventofalse,ventotrue' && chaves(true) === 'ventoV6false,ventoV6true');

    // (2) bosques: mais variância de densidade que a distribuição uniforme, com quase o mesmo número de árvores
    const area = [-80, -80, 80, 80];
    const pontos = (v6) => { const g = new THREE.Group(); V.plantar(g, { animar: [], v6 }, { n: 300, area, semente: 31, distMin: 3 }); const p = []; const M = new THREE.Matrix4(); g.traverse((o) => { if (ehVeg(o) && /true/.test(o.material.customProgramCacheKey())) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); p.push([M.elements[12], M.elements[14]]); } }); return p; };
    const p5 = pontos(false); const p6 = pontos(true);
    const d5 = dispersao(p5, area, 20); const d6 = dispersao(p6, area, 20);
    ok(`bosques: dispersão ${d6.toFixed(2)} (V6) > 2× ${d5.toFixed(2)} (uniforme), ${p6.length}/${p5.length} árvores`, d6 > 2 * d5 && p6.length >= p5.length * 0.95);
    // grama: mais densa perto do foco [0, 0] e mais rala longe
    const capim = (v6) => { const g = new THREE.Group(); V.plantar(g, { animar: [], v6 }, { especies: ['capim', 'flores', 'arbusto'], n: 500, area: [-60, -60, 60, 60], semente: 32, distMin: 1.2 }); const p = []; const M = new THREE.Matrix4(); g.traverse((o) => { if (ehVeg(o) && /true/.test(o.material.customProgramCacheKey())) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); p.push(Math.hypot(M.elements[12], M.elements[14])); } }); return p; };
    const dens = (ds, r0, r1) => ds.filter((d) => d >= r0 && d < r1).length / (Math.PI * (r1 * r1 - r0 * r0));
    const c5 = capim(false); const c6 = capim(true);
    ok(`grama V6: perto (< 15 m) ${dens(c6, 0, 15).toFixed(3)}/m² > 2× longe (40–60 m) ${dens(c6, 40, 60).toFixed(3)} e > V5 perto ${dens(c5, 0, 15).toFixed(3)}`, dens(c6, 0, 15) > 2 * dens(c6, 40, 60) && dens(c6, 0, 15) > dens(c5, 0, 15));
    // variação por instância: cores com matiz (r ≠ b) na V6, cinza (r = b) na V5
    const matiz = (v6) => { let n = 0; montar('plantar', v6).traverse((o) => { if (ehVeg(o)) for (let i = 0; i < o.count; i++) if (Math.abs(o.instanceColor.array[i * 3] - o.instanceColor.array[i * 3 + 2]) > 0.01) n++; }); return n; };
    ok('variação de matiz só na V6', matiz(false) === 0 && matiz(true) > 20);

    // (3) determinismo
    ok('V6 determinística: montar 2× = mesmas matrizes e cores (floresta e vegetar)', ['floresta', 'vegetar'].every((k) => assinatura(montar(k, true)) === assinatura(montar(k, true))));

    // (4) custo por perfil: ≤ +2 desenhos; alto ≤ +20% triângulos; econômico sem aumento
    const tab = tabelaCusto();
    const ruins = tab.filter((l) => l.v6.desenhos > l.v5.desenhos + 2
      || (l.perfil === 'alto' && l.v6.triangulos > 1.2 * l.v5.triangulos)
      || (l.perfil === 'economico' && (l.v6.triangulos > l.v5.triangulos || l.v6.instancias > l.v5.instancias)));
    ok(`custo: ${tab.length} combinações cenário × perfil no alvo${ruins.length ? ` (fora: ${ruins.map((l) => `${l.mundo}/${l.perfil}`).join(', ')})` : ''}`, !ruins.length);
    const eco = tab.filter((l) => l.perfil === 'economico'); const alto = tab.filter((l) => l.perfil === 'alto');
    ok('econômico com menos instâncias que o alto', eco.every((l, i) => l.v6.instancias < alto[i].v6.instancias));

    // (5) vento: espelho JS da fórmula GLSL
    V.definirVento(false, { clima: 'vento', horario: 'dia' });
    const desl = (x, z, t) => V.ventoV6(x, z, 4, t);
    const amostra = Array.from({ length: 40 }, (_, i) => desl(i * 3.1 - 60, (i % 7) * 5 - 15, 12.5));
    const distintos = new Set(amostra.map(([a, b]) => `${a.toFixed(5)},${b.toFixed(5)}`)).size;
    ok(`vento: ${distintos}/40 deslocamentos diferentes em 40 posições no mesmo t`, distintos === 40);
    // frente de rajada: ao longo da direção do vento a empurrada varia muito (não é igual em todo lugar)
    const dir = V.uniformesVentoV6.uVentoDir.value;
    const aFavor = Array.from({ length: 60 }, (_, i) => { const s = i - 30; const [a, b] = desl(dir.x * s, dir.y * s, 3); return a * dir.x + b * dir.y; });
    ok(`vento: frentes de rajada (empurrada de ${Math.min(...aFavor).toFixed(3)} a ${Math.max(...aFavor).toFixed(3)} m ao longo do vento)`, Math.max(...aFavor) - Math.min(...aFavor) > 0.15);
    ok('vento: mesmo t → mesmo deslocamento; nada no pé (altura 0)', amostra.every(([a, b], i) => { const [c, d] = desl(i * 3.1 - 60, (i % 7) * 5 - 15, 12.5); return a === c && b === d; }) && V.ventoV6(3, 4, 0, 7).every((v) => v === 0));
    const media = (clima, horario = 'dia') => { V.definirVento(clima === 'tempestade', { clima, horario }); let s = 0; for (let t = 0; t < 20; t += 0.25) s += Math.hypot(...V.ventoV6(5, -3, 4, t)); return s; };
    const mCalmo = media('limpo'); const mNublado = media('limpo', 'nublado'); const mChuva = media('chuva'); const mTemp = media('tempestade');
    ok('vento: força cresce de calmo → nublado → chuva → tempestade', mCalmo < mNublado && mNublado < mChuva && mChuva < mTemp);
    V.definirVento(true); const semAmb = V.uniformesVentoV6.uVentoForca.value; V.definirVento(false);
    ok('vento: sem clima (chamada antiga) cai em forte/fraco', semAmb === V.FORCA_VENTO_V6.vento && V.uniformesVentoV6.uVentoForca.value === V.FORCA_VENTO_V6.limpo);
    // material V6: shader com a função e os uniforms com nome claro (o Rust porta a mesma fórmula)
    let mat = null; montar('vegetar', true).traverse((o) => { if (ehVeg(o)) mat ||= o.material; });
    const sh = { uniforms: {}, vertexShader: '#include <common>\nvoid main() {\n#include <begin_vertex>\n}' };
    mat.onBeforeCompile(sh);
    ok('material V6: função ventoV6 e uniforms uTempo/uVentoForca/uVentoDir/uRajadaVel/uRajadaComp/uRigidez',
      /vec3 ventoV6\(vec3 base, float hh\)/.test(sh.vertexShader) && ['uTempo', 'uVentoForca', 'uVentoDir', 'uRajadaVel', 'uRajadaComp', 'uRigidez'].every((u) => sh.uniforms[u] && new RegExp(`uniform \\w+ ${u};`).test(sh.vertexShader)) && mat.userData.vento?.formula === 'v6');
  } finally {
    V.definirVento(false);
    if (semDocumento) delete globalThis.document;
  }
  return casos;
}

export function testarVegetacaoV6() {
  return casosVegetacao().filter(([, c]) => !c).map(([n]) => n);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--custo')) {
    if (typeof globalThis.document === 'undefined') globalThis.document = { createElement: () => new Canvas2D() };
    for (const l of tabelaCusto()) console.log(`${l.mundo.padEnd(19)} ${l.perfil.padEnd(12)} inst ${l.v5.instancias} → ${l.v6.instancias} · desenhos ${l.v5.desenhos} → ${l.v6.desenhos} · triângulos ${l.v5.triangulos} → ${l.v6.triangulos} (${((l.v6.triangulos / l.v5.triangulos - 1) * 100).toFixed(1)}%)`);
    process.exit(0);
  }
  const casos = casosVegetacao();
  for (const [n, c] of casos) console.log(`${c ? '✓' : '✗'} ${n}`);
  const falhas = casos.filter(([, c]) => !c).length;
  console.log(falhas ? `${falhas} falha(s)` : 'vegetação V6: tudo certo');
  process.exit(falhas ? 1 : 0);
}
