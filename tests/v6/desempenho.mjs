// Autoteste da V6 (desempenho e paridade Rust), sem Chrome:
//  - fundirAnimado (V6.16): o objeto animado fundido desenha os MESMOS vértices no mundo (imagem igual) com menos malhas;
//  - malhas desenháveis da demo-horizonte montada no Node (exportador --tempos), contra o teto medido;
//  - estrelas (Points) e vento V6 (V6.17/V6.18) presentes no pacote que o Rust lê.
// Roda sozinho (node tests/v6/desempenho.mjs, sai ≠ 0 se falhar) ou por testarDesempenhoV6().
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as THREE from 'three';
import '../../tools/canvas2d.mjs';
import { makeScenery, updateScenery } from '../../assets/index.js';
import { fundirAnimado } from '../../engine/lotes.js';
import { RIGIDEZ_V6 } from '../../engine/vegetacao.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
// malhas desenháveis da demo-horizonte em t=17 s (noite): 592 na V6.16 (cai para ~250 quando vida.js fundir os bichos); subir = regressão
const TETO_MALHAS_HORIZONTE = 600;

const M = new THREE.Matrix4();
const desenhaveis = (raizObj) => { let n = 0; raizObj.traverse((o) => { if (o.isMesh && o.visible && o.layers.mask & 1) n++; }); return n; };
// posições no mundo de tudo que é desenhado (skinned pela CPU, como o shader faz)
function verticesMundo(raizObj) {
  raizObj.updateMatrixWorld(true);
  const pts = []; const v = new THREE.Vector3();
  raizObj.traverse((o) => {
    if (!o.isMesh || !(o.layers.mask & 1)) return;
    for (let p = o; p; p = p.parent) if (!p.visible) return;
    if (o.isSkinnedMesh) o.skeleton.update();
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (o.isSkinnedMesh) { // como o shader: bindInv · osso · bind, depois o mundo; osso zerado = peça escondida
        const bm = o.skeleton.boneMatrices; const k = o.geometry.attributes.skinIndex.getX(i) * 16;
        if (bm[k + 15] === 0) continue;
        v.applyMatrix4(o.bindMatrix).applyMatrix4(M.fromArray(bm, k)).applyMatrix4(o.bindMatrixInverse).applyMatrix4(o.matrixWorld);
      } else v.applyMatrix4(o.matrixWorld);
      pts.push(`${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`);
    }
  });
  return [...new Set(pts)].sort(); // posições únicas: a fusão pode desindexar a geometria
}

function exportar(projeto, args) {
  const saida = path.join(os.tmpdir(), `mm-desemp-${process.pid}-${path.basename(projeto)}.json`);
  const r = spawnSync(process.execPath, [path.join(raiz, 'tools/exportar-cena.mjs'), projeto, ...args, '--saida', saida], { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`exportar ${projeto}: ${(r.stderr || r.stdout).trim().split('\n').slice(-3).join(' | ')}`);
  try { return JSON.parse(fs.readFileSync(saida, 'utf8')); } finally { fs.rmSync(saida, { force: true }); }
}

export async function testarDesempenhoV6() {
  const falhas = [];
  const ok = (c, msg) => { if (!c) falhas.push(msg); };

  // 1) fundirAnimado: mesmos vértices no mundo em dois tempos, menos malhas
  for (const asset of ['cata_vento', 'vaca']) {
    const a = makeScenery(asset, { fase: 1 }); const b = makeScenery(asset, { fase: 1 });
    const antes = desenhaveis(b);
    fundirAnimado(b);
    for (const o of [a, b]) { o.position.set(5, 0, -3); o.rotation.y = 0.7; o.scale.setScalar(1.3); } // como mundos.js: posiciona depois de fundir
    ok(desenhaveis(b) < antes, `${asset}: fundirAnimado não reduziu malhas (${antes} → ${desenhaveis(b)})`);
    for (const t of [0.4, 2.3]) {
      if (a.userData.update) { updateScenery(a, t); updateScenery(b, t); }
      const va = verticesMundo(a); const vb = verticesMundo(b);
      // arredondado a mm: ruído de float troca o último dígito; aceita o vizinho de 1 mm em cada eixo
      const sb = new Set(vb); const d = [-0.001, 0, 0.001];
      const perto = (s) => { const [x, y, z] = s.split(',').map(Number); return d.some((i) => d.some((j) => d.some((k) => sb.has(`${(x + i).toFixed(3)},${(y + j).toFixed(3)},${(z + k).toFixed(3)}`)))); };
      const fora = va.filter((x) => !sb.has(x) && !perto(x)).length;
      ok(va.length === vb.length && fora === 0,`${asset} t=${t}: fundido desenha outros vértices (${fora} de ${va.length} fora)`);
    }
  }
  // 1b) luz que pisca no update (sirene) não entra no material fundido: depois da fusão continua piscando
  {
    const amb = makeScenery('ambulancia', { sirene: true });
    fundirAnimado(amb);
    const brilhos = (t) => { updateScenery(amb, t); const v = []; amb.traverse((o) => { if (o.visible && o.material?.emissiveIntensity > 0) v.push(o.material.emissiveIntensity); }); return v.join(','); };
    let fundidaPisca = false; amb.traverse((o) => { if (o.userData.lote && o.material.userData?.dinamico) fundidaPisca = true; });
    ok(brilhos(0) !== brilhos(1 / 6) && !fundidaPisca, 'ambulancia: sirene parou de piscar depois de fundirAnimado');
  }

  // 2) demo-horizonte à noite: teto de malhas e estrelas (Points) no pacote
  try {
    const p = exportar('projects/demo-horizonte', ['--tempos', '17']);
    const am = p.amostras[0];
    const mats = new Map(am.materiais.map((m) => [m.hash, m]));
    const malhas = am.nos.filter((n) => /Mesh$/.test(n.tipo) && n.visivel && (n.camadas === undefined || n.camadas & 1)).length;
    ok(malhas <= TETO_MALHAS_HORIZONTE, `demo-horizonte: ${malhas} malhas desenháveis (teto ${TETO_MALHAS_HORIZONTE})`);
    const estrelas = am.nos.filter((n) => n.tipo === 'Points' && n.visivel).map((n) => mats.get(n.materiais?.[0]));
    ok(estrelas.some((m) => m?.tipo === 'PointsMaterial' && m.size > 0 && m.sizeAttenuation === false), 'demo-horizonte à noite: estrelas (Points visíveis, size em px) fora do pacote');
  } catch (e) { falhas.push(String(e.message || e)); }

  // 3) demo-vegetacao (V6, vento): rigidez por material e uniforms por quadro
  try {
    const c = exportar('projects/demo-vegetacao', ['--trilhas', '--cena', '0', '--previa']).trilhas[0];
    const rig = new Set(c.base.materiais.filter((m) => m.vento !== undefined).map((m) => m.vento));
    ok(rig.has(RIGIDEZ_V6.tronco) && rig.has(RIGIDEZ_V6.copa), `demo-vegetacao: materiais com vento V6 [${[...rig]}]`);
    const q = c.vento?.quadros || [];
    ok(c.vento?.formula === 'v6' && q.length === c.tempos.length, `demo-vegetacao: ${q.length} quadros de vento para ${c.tempos.length} tempos`);
    ok(q.every((x) => x.length === 6 && x.every(Number.isFinite)) && q.every((x, i) => !i || x[0] >= q[i - 1][0]), 'demo-vegetacao: quadro de vento fora do formato [uTempo, força, dirX, dirZ, vel, comp]');
    ok(q.some((x) => x[1] >= 1), 'demo-vegetacao: clima "vento" não chegou à força das rajadas (definirVento com ambInfo)');
  } catch (e) { falhas.push(String(e.message || e)); }
  return falhas;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const f = await testarDesempenhoV6();
  console.log(f.length ? `FALHOU (${f.length}):\n- ${f.join('\n- ')}` : 'desempenho V6: ok');
  process.exit(f.length ? 1 : 0);
}
