// Autoteste da física determinística (V5): queda sem atravessar o chão, bytes iguais, amostragem fora de ordem,
// rolamento com giro casado, troca de momento, cena sem física sem custo, pouso na mesa "fixo", montar a cena
// de novo (inclusive no meio) com os mesmos bytes, e tempo de pré-simulação. node tests/v5/fisica.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { simular, amostrar, HZ } from '../../engine/fisica.js';
import { construirCena, atualizarCena } from '../../engine/cena.js';

const parado = (x, y, z, q = [0, 0, 0, 1]) => () => [x, y, z, ...q];
const corpo = (o) => ({ esfera: false, meia: [0.2, 0.2, 0.2], de: 0, ate: 6, ...o, pose: parado(...o.p, o.q) });
const pose = (r, j) => r.dados.slice(j * 7, j * 7 + 7);
const baixo = (P, [hx, hy, hz], esfera) => { // ponto mais baixo do corpo
  if (esfera) return P[1] - hx;
  const [x, y, z, w] = P.slice(3);
  return P[1] - (Math.abs(2 * (x * y + z * w)) * hx + Math.abs(1 - 2 * (x * x + z * z)) * hy + Math.abs(2 * (y * z - x * w)) * hz);
};
const giroEntre = (a, b) => { // ângulo e eixo de a → b
  const [ax, ay, az, aw] = a.slice(3); const [bx, by, bz, bw] = b.slice(3);
  let x = -bw * ax + bx * aw - by * az + bz * ay; let y = -bw * ay + bx * az + by * aw - bz * ax; let z = -bw * az - bx * ay + by * ax + bz * aw;
  const w = bw * aw + bx * ax + by * ay + bz * az;
  const s = Math.hypot(x, y, z); if (w < 0) { x = -x; y = -y; z = -z; }
  return { ang: 2 * Math.atan2(s, Math.abs(w)), eixo: s ? [x / s, y / s, z / s] : [0, 0, 0] };
};
const bytes = (rs) => Buffer.concat(rs.map((r) => Buffer.from(r.dados.buffer, r.dados.byteOffset, r.dados.byteLength))).toString('base64');
const ctx = () => ({ scene: new THREE.Scene(), versao: 5, lotes: false, cameraEm: () => ({ pos: new THREE.Vector3(0, 3, 12) }) });

// cena da mesa: caixa e bola caem em cima de uma mesa "fixo"; outra bola é empurrada e cai pela beira
const MESA = {
  inicio: 0, fim: 5,
  objetos: [
    { id: 'mesa', asset: 'mesa', pos: [0, 0], fisica: 'fixo' },
    { id: 'cx', asset: 'caixa_madeira', escala: 0.4, pos: [-0.3, 1.6, 0], giro: 20, fisica: { de: 0.5 } },
    { id: 'bola', asset: 'forma', params: { tipo: 'esfera', tamanho: [0.3, 0.3, 0.3], cor: '#e53935' }, pos: [0.2, 1.2, 0.25], fisica: true },
    { id: 'bola2', asset: 'laranja', pos: [0.55, 0.76, -0.25], fisica: { empurrao: [['+1', [2.5, 0, 0]]], quique: 0.5 } },
    { id: 'enfeite', asset: 'caixa_madeira', pos: [3, 0] },
  ],
};

function casosFisica({ medir = null } = {}) {
  const casos = [];
  const ok = (nome, cond) => casos.push([nome, !!cond]);
  const q30 = [0, 0, Math.sin(Math.PI / 12), Math.cos(Math.PI / 12)];

  // (1) queda: caixa (inclinada e girando) e bola caem, quicam e param, sem atravessar o chão
  const queda = () => simular([
    corpo({ esfera: true, meia: [0.2, 0.2, 0.2], p: [0, 2, 0], quique: 0.5 }),
    corpo({ meia: [0.2, 0.2, 0.2], p: [1.5, 3, 0], q: q30, giro: [1, 0, 3] }),
  ]);
  const r1 = queda();
  let minY = Infinity;
  r1.forEach((r, i) => { for (let j = 0; j < r.n; j++) minY = Math.min(minY, baixo(pose(r, j), [0.2, 0.2, 0.2], i === 0)); });
  const fimB = pose(r1[0], r1[0].n - 1); const fimC = pose(r1[1], r1[1].n - 1);
  ok(`(1) caixa e bola caem e param sem atravessar o chão (y mín ${minY.toFixed(4)} m)`, minY >= -0.01 && r1.every((r) => r.n < 6 * HZ)
    && Math.abs(fimB[1] - 0.2) < 0.01 && Math.abs(baixo(fimC, [0.2, 0.2, 0.2], false)) < 0.01 && Math.abs(fimC[1] - 0.2) < 0.02);

  // (2) duas simulações iguais: os mesmos bytes
  ok('(2) duas simulações iguais dão os mesmos bytes', bytes(r1) === bytes(queda()));

  // (3) amostrar fora de ordem dá o mesmo resultado
  const ts = Array.from({ length: 200 }, (_, i) => (i * 0.0371) % 6);
  const emOrdem = ts.map((t) => [...amostrar(r1[1], t, new Float64Array(7))]);
  const fora = ts.map((t, i) => [i, t]).sort((a, b) => ((a[0] * 7919) % 200) - ((b[0] * 7919) % 200));
  const res = []; for (const [i, t] of fora) res[i] = [...amostrar(r1[1], t, new Float64Array(7))];
  ok('(3) amostrar fora de ordem dá o mesmo', JSON.stringify(res) === JSON.stringify(emOrdem));

  // (4) bola com velocidade rola e para pelo atrito, com o giro casado com o rolamento (Δx = r·Δθ, eixo −z)
  const [r4] = simular([corpo({ esfera: true, meia: [0.15, 0.15, 0.15], p: [0, 0.15, 0], vel: [3, 0, 0], ate: 10 })]);
  const a4 = pose(r4, 60); const b4 = pose(r4, 66);
  const g4 = giroEntre(a4, b4);
  const dx4 = b4[0] - a4[0];
  const fim4 = pose(r4, r4.n - 1);
  ok(`(4) bola rola ${fim4[0].toFixed(2)} m e para; Δx ${dx4.toFixed(3)} × r·Δθ ${(0.15 * g4.ang).toFixed(3)}`, r4.n < 10 * HZ && fim4[0] > 1 && fim4[0] < 9
    && dx4 > 0.01 && Math.abs(dx4 - 0.15 * g4.ang) < 0.1 * dx4 && g4.eixo[2] < -0.95 && Math.abs(fim4[1] - 0.15) < 0.005);

  // (5) duas bolas de frente (sem gravidade): o momento passa de uma para a outra e o total se conserva
  const [ra, rb] = simular([
    corpo({ esfera: true, meia: [0.2, 0.2, 0.2], p: [-1, 1, 0], vel: [3, 0, 0], ate: 2 }),
    corpo({ esfera: true, meia: [0.2, 0.2, 0.2], p: [0.5, 1, 0], ate: 2 }),
  ], [], { gravidade: 0 });
  const vel = (r, j) => (r.dados[(j + 1) * 7] - r.dados[j * 7]) * HZ;
  const antes = vel(ra, 15) + vel(rb, 15); const depois = vel(ra, 30) + vel(rb, 30); // batida em ~0,37 s (amostra 22)
  ok(`(5) bolas trocam momento: ${antes.toFixed(3)} → ${depois.toFixed(3)} (a ${vel(ra, 30).toFixed(2)}, b ${vel(rb, 30).toFixed(2)} m/s)`,
    Math.abs(depois - antes) < 0.02 * antes && vel(rb, 30) > 1.8 && vel(ra, 30) > 0 && vel(ra, 30) < 1.2);

  // (6) cena sem "fisica": nada é criado
  const semFis = construirCena({ ...MESA, objetos: MESA.objetos.map(({ fisica, ...o }) => o) }, ctx());
  ok('(6) cena sem física não cria nada', semFis.fisica === undefined && Object.values(semFis.ents).every((e) => !e.fisica));

  // (7) caixa e bola caem sobre a mesa "fixo" e param em cima dela; a bola empurrada cai pela beira até o chão
  const cena = construirCena(MESA, ctx());
  atualizarCena(cena, 4.9, []);
  const topo = cena.ents.mesa.tamanho[1];
  const pe = (id) => { const e = cena.ents[id]; return e.centro.clone().applyQuaternion(e.holder.quaternion).add(e.holder.position).y - e.tamanho[1] / 2; }; // parado: base = centro − meia altura
  ok(`(7) param em cima da mesa (topo ${topo.toFixed(2)}: caixa ${pe('cx').toFixed(3)}, bola ${pe('bola').toFixed(3)}; empurrada ${pe('bola2').toFixed(3)})`,
    Math.abs(pe('cx') - topo) < 0.03 && Math.abs(pe('bola') - topo) < 0.03 && Math.abs(pe('bola2')) < 0.03 && !cena.ents.mesa.fisica && !cena.ents.enfeite.fisica);

  // (9) montar a cena de novo, e de novo no meio do vídeo (depois de quadros desenhados), dá os mesmos bytes
  const b0 = bytes(cena.fisica);
  const c2 = construirCena(MESA, ctx());
  for (const t of [3.3, 0.2, 4.1]) atualizarCena(c2, t, []);
  const c3 = construirCena(MESA, ctx());
  ok('(9) montar a cena 2 vezes e de novo no meio dá os mesmos bytes', b0 === bytes(c2.fisica) && b0 === bytes(c3.fisica));
  const P = new THREE.Vector3(); atualizarCena(c3, 2.5, []); P.copy(c3.ents.cx.holder.position); atualizarCena(c2, 2.5, []);
  ok('(9b) o mesmo t põe o objeto no mesmo lugar nas duas montagens', P.equals(c2.ents.cx.holder.position));

  // (8) tempo de pré-simulação: 20 corpos × 30 s (mesa, pilha e empurrões que os acordam) < 200 ms
  const vinte = () => Array.from({ length: 20 }, (_, i) => corpo({
    esfera: i % 2 === 0, meia: [0.15 + (i % 3) * 0.05, 0.15, 0.15 + (i % 3) * 0.05], p: [(i % 5) * 0.45 - 1, 1 + Math.floor(i / 5) * 0.5, (i % 4) * 0.3 - 0.45],
    ate: 30, giro: [i % 3, 0, (i % 2) * 2], empurroes: [5, 10, 15, 20, 25].map((t, k) => [t + i * 0.01, [((i + k) % 3) - 1, 2, ((i * k) % 3) - 1]]),
  }));
  const mesa = [{ meia: [0.8, 0.38, 0.45], pose: parado(0, 0.38, 0) }];
  simular(vinte(), mesa); // aquece o JIT
  // melhor de 3: com o PC ocupado (outros testes, Chrome) uma rodada sozinha chegava a 308 ms; o que se mede é o custo, não a fila do processador
  let t20 = Infinity, r20;
  for (let k = 0; k < 3; k++) { const t0 = performance.now(); r20 = simular(vinte(), mesa); t20 = Math.min(t20, performance.now() - t0); }
  ok(`(8) pré-simulação 20 corpos × 30 s: ${t20.toFixed(0)} ms (< 200)`, t20 < 200);
  if (medir) {
    // pior caso: 64 bolas e caixas quicando sem parar por 60 s, todas juntas (colisões o tempo todo)
    const pior = Array.from({ length: 64 }, (_, i) => corpo({ esfera: i % 3 !== 0, meia: [0.2, 0.2, 0.2], p: [(i % 8) * 0.5 - 2, 1 + Math.floor(i / 8) * 0.6, ((i * 3) % 8) * 0.5 - 2], quique: 1, atrito: 0.2, ate: 60, vel: [(i % 5) - 2, 0, (i % 7) - 3] }));
    const muros = [[-3.2, 0], [3.2, 0], [0, -3.2], [0, 3.2]].map(([x, z]) => ({ meia: x ? [0.2, 2, 3.4] : [3.4, 2, 0.2], pose: parado(x, 2, z) }));
    let t64 = performance.now(); const r64 = simular(pior, muros); t64 = performance.now() - t64;
    const kb = (rs) => rs.reduce((s, r) => s + r.dados.byteLength, 0) / 1024;
    const seg = (rs) => rs.reduce((s, r) => s + r.n / HZ, 0);
    medir.push(`20 corpos × 30 s: ${t20.toFixed(0)} ms; amostras ${kb(r20).toFixed(0)} KB em ${seg(r20).toFixed(0)} corpo·s ativos (${(kb(r20) / seg(r20)).toFixed(2)} KB por corpo·s)`);
    medir.push(`pior caso 64 corpos × 60 s quicando entre muros: ${t64.toFixed(0)} ms; amostras ${kb(r64).toFixed(0)} KB (${(kb(r64) / seg(r64)).toFixed(2)} KB por corpo·s)`);
  }
  return casos;
}

export const testarFisica = (op) => casosFisica(op).filter(([, c]) => !c).map(([n]) => n);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const medir = [];
  const casos = casosFisica({ medir });
  for (const [n, c] of casos) console.log(`  ${c ? '✓' : '✗'} ${n}`);
  for (const m of medir) console.log(`  · ${m}`);
  const falhas = casos.filter(([, c]) => !c).length;
  console.log(falhas ? `${falhas} teste(s) de física falharam.` : 'Física: todos os testes passaram.');
  process.exit(falhas ? 1 : 0);
}