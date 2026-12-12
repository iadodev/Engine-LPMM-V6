// Autoteste da V7: os quatro objetos explicativos (agua_subindo, vidro_trincado, choque_eletrico, titulo_arco)
// e os ajustes de versão (arquibancada leve no perfil econômico). Cada objeto: monta todas as variantes, a etapa
// muda o desenho de verdade, o mesmo t dá sempre o mesmo resultado (função pura do tempo), custo baixo de
// desenhos e nada abaixo do chão. Roda sozinho (node tests/v7/explicativos.mjs, sai ≠ 0 se falhar) ou por testarExplicativosV7().
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { makeScenery, SCENERY } from '../../assets/index.js';
import { paramsDoPerfil } from '../../engine/cena.js';

const NOVOS = { agua_subindo: 12, vidro_trincado: 12, choque_eletrico: 12, titulo_arco: 24 }; // teto de desenhos visíveis
const NO_AR = new Set(['choque_eletrico']); // origem no meio do raio: vai no ar com pos [x, y, z]
const SEM_TEMPO = new Set(['vidro_trincado']); // só a etapa mexe

function desenhos(g) { let n = 0; g.traverseVisible((o) => { if (o.isMesh && (!o.isInstancedMesh || o.count)) n++; }); return n; }
// assinatura do que aparece: matriz do mundo + visibilidade de cada malha + matrizes das instâncias
function assinatura(g) {
  g.updateMatrixWorld(true);
  const out = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
    out.push(vis ? 1 : 0, ...o.matrixWorld.elements.map((x) => +x.toFixed(5)));
    if (o.isInstancedMesh) out.push(...Array.from(o.instanceMatrix.array, (x) => +x.toFixed(5)));
  });
  return out.join(',');
}
const pose = (g, q, t) => { g.userData.setProgress?.(q); g.userData.update?.(t); return g; };

export function casosExplicativos() {
  const casos = [];
  for (const [id, teto] of Object.entries(NOVOS)) {
    const def = SCENERY[id];
    casos.push([`${id}: registrado`, !!def]);
    if (!def) continue;
    for (const v of [undefined, ...Object.keys(def.variants || {})]) {
      const nome = `${id}${v ? `/${v}` : ''}`;
      let g;
      try { g = makeScenery(id, v ? { variant: v } : {}); } catch (e) { casos.push([`${nome}: monta (${e.message})`, false]); continue; }
      casos.push([`${nome}: tem setProgress${SEM_TEMPO.has(id) ? '' : ' e update'}`, typeof g.userData.setProgress === 'function' && (SEM_TEMPO.has(id) || typeof g.userData.update === 'function')]);
      // etapa muda o desenho (0 → 1), e os extremos fora da faixa não quebram
      const a0 = assinatura(pose(g, 0, 2)); const a1 = assinatura(pose(g, 1, 2));
      casos.push([`${nome}: etapa muda o desenho`, a0 !== a1]);
      let ok = true; try { pose(g, -3, 2); pose(g, 7, 2); } catch { ok = false; }
      casos.push([`${nome}: etapa fora de 0..1 não quebra`, ok]);
      // determinismo: mesmo (etapa, t) em outra ordem dá o mesmo resultado
      const x = assinatura(pose(g, 0.6, 3.37)); pose(g, 0.1, 9.2); pose(g, 0.9, 0.4);
      casos.push([`${nome}: mesmo t, mesmo desenho`, x === assinatura(pose(g, 0.6, 3.37))]);
      const g2 = makeScenery(id, v ? { variant: v } : {});
      casos.push([`${nome}: duas cópias iguais`, x === assinatura(pose(g2, 0.6, 3.37))]);
      // custo e chão
      const d = desenhos(pose(g, 1, 3.37));
      casos.push([`${nome}: ${d} desenho(s) visíveis (teto ${teto})`, d > 0 && d <= teto]);
      const caixa = new THREE.Box3().setFromObject(g);
      if (!NO_AR.has(id)) casos.push([`${nome}: nada abaixo do chão`, caixa.min.y > -0.05]);
    }
  }
  // arquibancada: só a V7 com perfil econômico fica leve; V6 e outros perfis intocados
  const o = { asset: 'arquibancada', params: { torcedores: 1200, hz: 10 } };
  const leve = paramsDoPerfil(o, { versao: 7, perfil: { nome: 'economico' } });
  casos.push(['arquibancada V7 econômico: metade dos torcedores e da taxa', leve.torcedores === 600 && leve.hz === 5]);
  casos.push(['arquibancada V6 econômico: intocada', JSON.stringify(paramsDoPerfil(o, { versao: 6, perfil: { nome: 'economico' } })) === JSON.stringify(o.params)]);
  casos.push(['arquibancada V7 equilibrado: intocada', JSON.stringify(paramsDoPerfil(o, { versao: 7, perfil: { nome: 'equilibrado' } })) === JSON.stringify(o.params)]);
  casos.push(['outros objetos: params copiados sem mudança', JSON.stringify(paramsDoPerfil({ asset: 'casa_simples', params: { a: 1 } }, { versao: 7, perfil: { nome: 'economico' } })) === '{"a":1}']);
  return casos;
}

export function testarExplicativosV7() {
  return casosExplicativos().filter(([, c]) => !c).map(([n]) => n);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const casos = casosExplicativos();
  for (const [n, c] of casos) console.log(`${c ? '✓' : '✗'} ${n}`);
  const falhas = casos.filter(([, c]) => !c).length;
  console.log(falhas ? `${falhas} falha(s)` : 'explicativos V7: tudo certo');
  process.exit(falhas ? 1 : 0);
}
